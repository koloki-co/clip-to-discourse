// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { topicIdFromInput } from "../shared/destination.js";
import { isValidForumUrl } from "../shared/forum-url.js";

import {
  EMPTY_FORUM_FIELDS,
  getSettingsState,
  isProfileConnected,
  normalizeBaseUrl,
  saveProfile,
  addProfile,
  duplicateProfile,
  deleteProfile,
  setActiveProfile,
  saveGlobalSettings
} from "../shared/settings.js";
import { AUTH_METHODS, CLIP_STYLES, DESTINATIONS } from "../shared/constants.js";
import {
  checkUserApiVersion,
  createUserApiDeviceRequest,
  listCategories,
  listTags,
  pollUserApiDeviceRequest,
  revokeUserApiKey,
  testConnection,
  TransientForumError
} from "../shared/discourse.js";
import { attachTagAutocomplete } from "../shared/tag-autocomplete.js";
import {
  decryptUserApiPayload,
  generateUserApiKeyPair
} from "../shared/user-api-crypto.js";
import { applyTheme } from "../shared/theme.js";

// Options page controller for managing profiles and defaults.
const form = document.getElementById("settings-form");
const statusEl = document.getElementById("status");
const headerStatus = document.getElementById("headerStatus");
const saveButtons = document.querySelectorAll(".save-settings");
const testButton = document.getElementById("testConnection");
const profileList = document.getElementById("profileList");
const addProfileButton = document.getElementById("addProfile");
const renameProfileButton = document.getElementById("renameProfile");
const duplicateProfileButton = document.getElementById("duplicateProfile");
const deleteProfileButton = document.getElementById("deleteProfile");
const profileRenamePanel = document.getElementById("profileRenamePanel");
const profileNameInput = document.getElementById("profileName");
const profileNameError = document.getElementById("profileNameError");
const saveProfileNameButton = document.getElementById("saveProfileName");
const cancelRenameProfileButton = document.getElementById("cancelRenameProfile");
const profileCreatePanel = document.getElementById("profileCreatePanel");
const newProfileNameInput = document.getElementById("newProfileName");
const newProfileNameError = document.getElementById("newProfileNameError");
const createProfileButton = document.getElementById("createProfile");
const cancelAddProfileButton = document.getElementById("cancelAddProfile");
const profileDeletePanel = document.getElementById("profileDeletePanel");
const profileDeleteName = document.getElementById("profileDeleteName");
const confirmDeleteProfileButton = document.getElementById("confirmDeleteProfile");
const cancelDeleteProfileButton = document.getElementById("cancelDeleteProfile");
const extensionVersion = document.getElementById("extensionVersion");
const authTabButtons = Array.from(document.querySelectorAll(".auth-tab"));
const authPanelAdmin = document.getElementById("authPanelAdmin");
const authPanelUser = document.getElementById("authPanelUser");
const checkUserApiSupportButton = document.getElementById("checkUserApiSupport");
const connectUserApiButton = document.getElementById("connectUserApi");
const revokeUserApiButton = document.getElementById("revokeUserApi");
const userApiStatusEl = document.getElementById("userApiStatus");
const userApiRedirectUrlEl = document.getElementById("userApiRedirectUrl");
const userApiConnectionIndicator = document.getElementById("userApiConnectionIndicator");
const userApiConnectionState = document.getElementById("userApiConnectionState");
const userApiDeviceCodePanel = document.getElementById("userApiDeviceCodePanel");
const userApiDeviceCode = document.getElementById("userApiDeviceCode");
const defaultCategoryStatus = document.getElementById("defaultCategoryStatus");
const defaultTagsDatalist = document.getElementById("default-tags-list");
const defaultTagsStatus = document.getElementById("defaultTagsStatus");

// Cache field references to simplify validation and save logic.
const fields = {
  useFaviconForIcon: document.getElementById("useFaviconForIcon"),
  theme: document.getElementById("theme"),
  baseUrl: document.getElementById("baseUrl"),
  authMethod: document.getElementById("authMethod"),
  apiUsername: document.getElementById("apiUsername"),
  apiKey: document.getElementById("apiKey"),
  userApiKey: document.getElementById("userApiKey"),
  userApiClientId: document.getElementById("userApiClientId"),
  defaultClipStyle: document.getElementById("defaultClipStyle"),
  defaultDestination: document.getElementById("defaultDestination"),
  defaultCategoryId: document.getElementById("defaultCategoryId"),
  defaultTopicId: document.getElementById("defaultTopicId"),
  defaultTags: document.getElementById("defaultTags"),
  titleTemplate: document.getElementById("titleTemplate"),
  titleUrlTemplate: document.getElementById("titleUrlTemplate"),
  excerptTemplate: document.getElementById("excerptTemplate"),
  fullTextTemplate: document.getElementById("fullTextTemplate"),
  textSelectionTemplate: document.getElementById("textSelectionTemplate")
};

// Error spans for validation feedback.
const errors = {
  baseUrl: document.getElementById("baseUrlError"),
  apiUsername: document.getElementById("apiUsernameError"),
  apiKey: document.getElementById("apiKeyError")
};

let profiles = [];
let activeProfileId = "";
let formBaseUrl = "";
let categoriesLoadedForProfileId = "";
let busy = false;
// Profile names have their own actions. The client ID is generated internally.
const globalFields = [fields.theme, fields.useFaviconForIcon];
const forumFields = Object.keys(EMPTY_FORUM_FIELDS).map(name => fields[name]);
const profileFields = Object.values(fields).filter(field =>
  field !== fields.userApiClientId && !globalFields.includes(field)
);
const savedValues = new Map();
const resetDefaultTagSuggestions = attachTagAutocomplete({
  input: fields.defaultTags,
  datalist: defaultTagsDatalist,
  status: defaultTagsStatus,
  async getTags(signal) {
    // Typing or tabbing around Settings must not request access or send
    // stored credentials to an unsaved address.
    const profile = profiles.find(({ id }) => id === activeProfileId);
    const { baseUrl, authMethod } = activeProfileCredentials();
    if (!isProfileConnected(profile) || profile.baseUrl !== baseUrl || profile.authMethod !== authMethod) {
      throw new Error("Save a connected profile to load tag suggestions, or enter tags manually.");
    }
    if (!await chrome.permissions.contains({ origins: [getOriginPattern(baseUrl)] })) {
      throw new Error("Save the profile to grant browser access, or enter tags manually.");
    }
    return signal.aborted ? [] : listTags({ ...profile, signal });
  }
});

const USER_API_SCOPES = "read,write";
const USER_API_APPLICATION_NAME = "Clip To Discourse";

function createUserApiClientId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `clip-to-discourse-${crypto.randomUUID()}`;
  }
  return `clip-to-discourse-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function randomHex(length) {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, length);
}

function setUserApiStatus(message, isError = false) {
  if (!userApiStatusEl) {
    return;
  }
  userApiStatusEl.textContent = message;
  userApiStatusEl.classList.toggle("is-error", isError);
}

function setUserApiDeviceCode(code = "") {
  userApiDeviceCode.textContent = code;
  userApiDeviceCodePanel.classList.toggle("hidden", !code);
}

function activeProfileCredentials() {
  return {
    baseUrl: normalizeBaseUrl(fields.baseUrl.value),
    authMethod: getActiveAuthMethod(),
    apiUsername: fields.apiUsername.value.trim(),
    apiKey: fields.apiKey.value.trim(),
    userApiKey: fields.userApiKey.value.trim(),
    userApiClientId: fields.userApiClientId.value.trim()
  };
}

function setDefaultCategoryOptions(categories, selectedId = "") {
  fields.defaultCategoryId.innerHTML = '<option value="">Select a category</option>';
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = String(category.id);
    option.textContent = category.name;
    fields.defaultCategoryId.appendChild(option);
  });
  if (selectedId && !categories.some((category) => String(category.id) === String(selectedId))) {
    const option = document.createElement("option");
    option.value = String(selectedId);
    option.textContent = `Category ${selectedId}`;
    fields.defaultCategoryId.appendChild(option);
  }
  fields.defaultCategoryId.value = selectedId;
}

let categoriesLoading = false;

async function loadDefaultCategories() {
  const profile = activeProfileCredentials();
  const requestId = activeProfileId;
  const stillCurrent = () => requestId === activeProfileId && profile.baseUrl === activeProfileCredentials().baseUrl;
  if (!profile.baseUrl || categoriesLoadedForProfileId === activeProfileId) {
    return;
  }
  if (categoriesLoading) {
    return;
  }
  if (!validateBaseUrlField()) {
    defaultCategoryStatus.textContent = "Check the HTTPS forum address before loading categories.";
    return;
  }
  if (profile.authMethod === AUTH_METHODS.USER_API && !profile.userApiKey) {
    defaultCategoryStatus.textContent = "Authorize this profile before loading categories.";
    return;
  }
  if (profile.authMethod === AUTH_METHODS.ADMIN_API_KEY && (!profile.apiUsername || !profile.apiKey)) {
    defaultCategoryStatus.textContent = "Enter the API username and key before loading categories.";
    return;
  }

  categoriesLoading = true;
  fields.defaultCategoryId.disabled = true;
  defaultCategoryStatus.textContent = "Loading categories...";
  try {
    await ensureHostPermission(profile.baseUrl);
    if (!stillCurrent()) return;
    const selectedId = fields.defaultCategoryId.value;
    const categories = await listCategories(profile);
    if (!stillCurrent()) return;
    setDefaultCategoryOptions(categories, selectedId);
    categoriesLoadedForProfileId = activeProfileId;
    defaultCategoryStatus.textContent = categories.length
      ? `${categories.length} available categories loaded.`
      : "No categories are available to this account.";
  } catch (error) {
    if (stillCurrent()) defaultCategoryStatus.textContent = error.message || "Categories could not be loaded.";
  } finally {
    fields.defaultCategoryId.disabled = busy;
    categoriesLoading = false;
  }
}

function ensureUserApiClientId() {
  if (fields.userApiClientId.value.trim()) {
    return fields.userApiClientId.value.trim();
  }
  const clientId = createUserApiClientId();
  fields.userApiClientId.value = clientId;
  return clientId;
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function getActiveAuthMethod() {
  return fields.authMethod.value === AUTH_METHODS.USER_API
    ? AUTH_METHODS.USER_API
    : AUTH_METHODS.ADMIN_API_KEY;
}

function setAuthMethod(authMethod) {
  const nextAuthMethod = authMethod === AUTH_METHODS.USER_API
    ? AUTH_METHODS.USER_API
    : AUTH_METHODS.ADMIN_API_KEY;

  fields.authMethod.value = nextAuthMethod;
  resetDefaultTagSuggestions();

  authTabButtons.forEach((button) => {
    const isActive = button.dataset.authMethod === nextAuthMethod;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  if (nextAuthMethod === AUTH_METHODS.USER_API) {
    authPanelAdmin.classList.add("hidden");
    authPanelUser.classList.remove("hidden");
  } else {
    authPanelAdmin.classList.remove("hidden");
    authPanelUser.classList.add("hidden");
  }
}

function refreshUserApiControls() {
  const isAuthorized = isValidForumUrl(fields.baseUrl.value) && Boolean(fields.userApiKey.value.trim());
  revokeUserApiButton.disabled = busy || !isAuthorized;
  connectUserApiButton.textContent = isAuthorized
    ? "Authorize again"
    : "Authorize Clip To Discourse";
  userApiConnectionIndicator.classList.toggle("connected", isAuthorized);
  userApiConnectionState.textContent = isAuthorized ? "Authorized" : "Not authorized";
}

function setExtensionVersion() {
  if (!extensionVersion) {
    return;
  }
  const version =
    typeof chrome !== "undefined" && chrome.runtime?.getManifest
      ? chrome.runtime.getManifest().version
      : "dev";
  extensionVersion.textContent = version;
}

function setStatus(message, isError = false) {
  headerStatus.textContent = "";
  headerStatus.classList.remove("is-error");
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
}

function setSaveStatus(message, isError = false) {
  setStatus(message, isError);
  headerStatus.textContent = message;
  headerStatus.classList.toggle("is-error", isError);
}

function fieldValue(field) {
  return field.type === "checkbox" ? field.checked : field.value;
}

function valuesFor(controls) {
  return Object.fromEntries(controls.map(field => [field.name, fieldValue(field)]));
}

function rememberSavedValues(controls) {
  for (const field of controls) savedValues.set(field, fieldValue(field));
}

function hasChanged(field) {
  return savedValues.has(field) && fieldValue(field) !== savedValues.get(field);
}

function updateSaveButtons() {
  const disabled = busy || !(profileFields.some(hasChanged) || globalFields.some(hasChanged));
  for (const button of saveButtons) button.disabled = disabled;
}

function handleSettingsEdit(event) {
  if (!savedValues.has(event.target)) return;
  const error = errors[event.target.id];
  if (error) error.textContent = "";
  if (event.target === fields.baseUrl && /^http:/i.test(fields.baseUrl.value)) validateBaseUrlField();
  if (headerStatus.textContent) setStatus("");
  updateSaveButtons();
}

function clearErrors() {
  errors.baseUrl.textContent = "";
  errors.apiUsername.textContent = "";
  errors.apiKey.textContent = "";
}

function validateBaseUrlField() {
  const baseUrl = fields.baseUrl.value.trim();
  if (!baseUrl) {
    errors.baseUrl.textContent = "Enter your forum’s HTTPS address.";
    return false;
  }

  if (!isValidForumUrl(baseUrl)) {
    errors.baseUrl.textContent = /^http:/i.test(baseUrl)
      ? "HTTP forums are no longer supported. Enter your forum’s HTTPS address and reconnect."
      : "Enter a valid HTTPS forum address, such as https://forum.example.com.";
    return false;
  }

  return true;
}

// Convert a base URL into a Chrome host permission pattern.
function getOriginPattern(baseUrl) {
  if (!isValidForumUrl(baseUrl)) throw new Error("Enter a valid HTTPS forum address.");
  return `https://${new URL(baseUrl).hostname}/*`;
}

// Ensure the extension has permission to call the Discourse instance.
async function ensureHostPermission(baseUrl) {
  const originPattern = getOriginPattern(baseUrl);
  // Already-granted hosts resolve silently. An intervening async contains()
  // call loses the user gesture required by Firefox.
  const granted = await chrome.permissions.request({ origins: [originPattern] });
  if (!granted) {
    throw new Error(`Browser access to ${new URL(baseUrl).origin} was not granted. Allow access when your browser asks so Clip To Discourse can connect directly to it.`);
  }
  return true;
}

function validateFields() {
  clearErrors();
  let isValid = true;

  if (!validateBaseUrlField()) {
    isValid = false;
  }

  if (getActiveAuthMethod() === AUTH_METHODS.ADMIN_API_KEY) {
    if (!fields.apiUsername.value.trim()) {
      errors.apiUsername.textContent = "API Username is required.";
      isValid = false;
    }

    if (!fields.apiKey.value.trim()) {
      errors.apiKey.textContent = "API Key is required.";
      isValid = false;
    }
  }

  return isValid;
}

// Populate the profile selector list.
function renderProfiles() {
  profileList.innerHTML = "";
  profiles.forEach((profile) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "profile-list-item";
    button.dataset.profileId = profile.id;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(profile.id === activeProfileId));
    button.disabled = busy;
    button.textContent = profile.name || "Untitled";
    profileList.appendChild(button);
  });
  deleteProfileButton.disabled = busy || profiles.length <= 1;
}

// Apply the active profile into the form fields.
function fillProfileForm(profile) {
  clearErrors();
  fields.baseUrl.value = profile.baseUrl || "";
  if (fields.baseUrl.value) validateBaseUrlField();
  formBaseUrl = fields.baseUrl.value;
  setAuthMethod(profile.authMethod || AUTH_METHODS.USER_API);
  fields.apiUsername.value = profile.apiUsername || "";
  fields.apiKey.value = profile.apiKey || "";
  fields.userApiKey.value = profile.userApiKey || "";
  fields.userApiClientId.value = profile.userApiClientId || createUserApiClientId();
  fields.defaultClipStyle.value = profile.defaultClipStyle || CLIP_STYLES.TITLE_URL;
  fields.defaultDestination.value = profile.defaultDestination || DESTINATIONS.NEW_TOPIC;
  categoriesLoadedForProfileId = "";
  setDefaultCategoryOptions([], profile.defaultCategoryId || "");
  defaultCategoryStatus.textContent = "Categories load when this field is opened.";
  fields.defaultTopicId.value = profile.defaultTopicId || "";
  fields.defaultTags.value = profile.defaultTags || "";
  fields.titleTemplate.value = profile.titleTemplate || "{{title}}";
  fields.titleUrlTemplate.value = profile.titleUrlTemplate || "";
  fields.excerptTemplate.value = profile.excerptTemplate || "";
  fields.fullTextTemplate.value = profile.fullTextTemplate || "";
  fields.textSelectionTemplate.value = profile.textSelectionTemplate || "";
  setUserApiStatus("");
  setUserApiDeviceCode();
  refreshUserApiControls();
  rememberSavedValues(profileFields);
}

// Pull settings from storage and refresh the form UI.
async function loadSettings() {
  const state = await getSettingsState();
  profiles = state.profiles || [];
  activeProfileId = state.activeProfileId;
  fields.theme.value = state.theme;
  fields.useFaviconForIcon.checked = state.useFaviconForIcon;
  rememberSavedValues(globalFields);
  applyTheme(state.theme);
  renderProfiles();
  fillProfileForm(state.activeProfile);
  updateSaveButtons();
}

// The popup can switch the active profile while Settings is awaiting approval.
// Keep editing the profile we saved without changing the popup's selection.
async function updateProfile(profileId, changes) {
  const original = profiles.find(profile => profile.id === profileId);
  const saved = await saveProfile(profileId, changes, original);
  profiles = profiles.map(profile => profile.id === profileId ? saved : profile);
  return saved;
}

// Authorising and revoking write only the connection. Keep any edits to
// defaults and global preferences pending until the user chooses Save.
async function saveConnection(profileId, connection) {
  const profile = await updateProfile(profileId, connection);
  for (const name of Object.keys(connection)) {
    fields[name].value = profile[name];
  }
  formBaseUrl = profile.baseUrl;
  // Compare pending edits with what storage kept or cleared, including any
  // admin key that belonged to the previous address.
  for (const field of [fields.baseUrl, fields.authMethod, ...forumFields]) {
    if (savedValues.has(field)) savedValues.set(field, profile[field.name]);
  }
  setAuthMethod(profile.authMethod);
  categoriesLoadedForProfileId = "";
  defaultCategoryStatus.textContent = "Categories load when this field is opened.";
  setUserApiDeviceCode();
}

function setBusy(disabled) {
  busy = disabled;
  // Include open create, rename and delete panels and the external Save button.
  for (const control of form.elements) control.disabled = disabled;
  fields.defaultCategoryId.disabled = disabled || categoriesLoading;
  deleteProfileButton.disabled = disabled || profiles.length <= 1;
  refreshUserApiControls();
  updateSaveButtons();
}

async function saveProfileForm() {
  const profileId = activeProfileId;
  const profile = valuesFor(profileFields);
  const topic = profile.defaultTopicId.trim();
  profile.defaultTopicId = topic ? String(topicIdFromInput(topic, profile.baseUrl)) : "";
  await ensureHostPermission(profile.baseUrl);
  profile.userApiClientId = profile.authMethod === AUTH_METHODS.USER_API
    ? ensureUserApiClientId()
    : fields.userApiClientId.value;
  fillProfileForm(await updateProfile(profileId, profile));
}

// Local and sync storage can fail independently. Record each successful
// write immediately so a retry only touches the settings still pending.
async function handleSubmit(event) {
  event.preventDefault();
  if (busy) return;
  const saveLocal = profileFields.some(hasChanged);
  const changedGlobals = globalFields.filter(hasChanged);
  if (!saveLocal && !changedGlobals.length) return;

  if (saveLocal && !validateFields()) {
    setSaveStatus("Fix the highlighted fields and try again.", true);
    return;
  }

  setBusy(true);
  setSaveStatus("Saving...");

  try {
    if (saveLocal) await saveProfileForm();
    if (changedGlobals.length) {
      await saveGlobalSettings(valuesFor(changedGlobals));
      rememberSavedValues(changedGlobals);
    }
    setSaveStatus("Settings saved.");
  } catch (error) {
    setSaveStatus(error.message || "Failed to save settings.", true);
  } finally {
    setBusy(false);
  }
}

async function handleThemeChange() {
  const theme = fields.theme.value;
  applyTheme(theme);
  try {
    await saveGlobalSettings({ theme });
    savedValues.set(fields.theme, theme);
  } catch (error) {
    setStatus(error.message || "Failed to save theme preference.", true);
  } finally {
    updateSaveButtons();
  }
}

async function verifiedUsername(credentials) {
  const { username } = await testConnection(credentials);
  if (!username) {
    throw new Error("The forum did not confirm your account. Check the credentials for this profile.");
  }
  return username;
}

// Validate credentials against the Discourse API without saving.
async function handleTestConnection() {
  if (!validateFields()) {
    setStatus("Fix the highlighted fields and try again.", true);
    return;
  }

  if (getActiveAuthMethod() === AUTH_METHODS.USER_API && !fields.userApiKey.value.trim()) {
    setUserApiStatus("Authorize Clip To Discourse before testing the connection.", true);
    setStatus("User API authorization is required.", true);
    return;
  }

  setBusy(true);
  setUserApiStatus("");
  setStatus("Testing connection...");

  try {
    const credentials = activeProfileCredentials();
    await ensureHostPermission(credentials.baseUrl);
    const username = await verifiedUsername(credentials);
    setStatus(`Connection successful - authenticated as @${username}.`);
  } catch (error) {
    setStatus(error.message || "Connection failed.", true);
  } finally {
    setBusy(false);
  }
}

function getUserApiRedirectUrl() {
  if (typeof chrome === "undefined" || !chrome.identity?.getRedirectURL) {
    throw new Error("Browser identity API is unavailable. Ensure the extension has identity permission.");
  }
  return chrome.identity.getRedirectURL("discourse-user-api");
}

function setUserApiRedirectUrl() {
  if (!userApiRedirectUrlEl) {
    return;
  }
  try {
    userApiRedirectUrlEl.textContent = getUserApiRedirectUrl();
  } catch {
    userApiRedirectUrlEl.textContent = "Unavailable";
  }
}

async function handleCheckUserApiSupport() {
  clearErrors();
  setUserApiStatus("");

  if (!validateBaseUrlField()) {
    setStatus("Fix the highlighted fields and try again.", true);
    return;
  }

  setBusy(true);
  setUserApiStatus("Checking API version...");

  try {
    const baseUrl = normalizeBaseUrl(fields.baseUrl.value);
    await ensureHostPermission(baseUrl);
    const capabilities = await checkUserApiVersion({ baseUrl });
    const versionText = capabilities.version ? `User API version: ${capabilities.version}.` : "User API endpoint is reachable.";
    const flowText = capabilities.supportsDeviceCode
      ? " Device authorization is supported."
      : " Redirect authorization will be used.";
    setUserApiStatus(`${versionText}${flowText}`);
    setStatus("User API check successful.");
  } catch (error) {
    setUserApiStatus(error.message || "Failed to check User API support.", true);
    setStatus(error.message || "Failed to check User API support.", true);
  } finally {
    setBusy(false);
  }
}

async function waitForDeviceApproval(baseUrl, deviceRequest) {
  const instructions = "Complete authorization in the Discourse window. This page will update automatically.";
  setUserApiStatus(instructions);
  const deadline = Date.now() + (deviceRequest.expires_in ?? 600) * 1000;
  let interval = Math.max(deviceRequest.interval ?? 5, 1) * 1000;
  let lastError;
  while (Date.now() < deadline) {
    await wait(Math.min(interval, deadline - Date.now()));
    if (Date.now() >= deadline) break;

    let result;
    try {
      result = await pollUserApiDeviceRequest({ baseUrl, deviceCode: deviceRequest.device_code });
    } catch (error) {
      if (!(error instanceof TransientForumError)) throw error;
      if (!lastError) setUserApiStatus("Waiting for the forum to respond. Retrying automatically.");
      lastError = error;
      continue;
    }

    if (result.status === "authorized") return result.payload;
    if (result.status === "access_denied") throw new Error("Authorization was denied in Discourse.");
    if (result.status === "expired_token") throw new Error("Authorization expired. Try again.");
    if (result.status === "slow_down") {
      if (interval < 30000) interval = Math.min(interval * 2, 30000);
    } else if (result.status !== "authorization_pending") {
      throw new Error("Discourse returned an unexpected authorization status. Try authorizing again.");
    }
    if (lastError) setUserApiStatus(instructions);
    lastError = undefined;
  }
  throw lastError ?? new Error("Authorization timed out. Try again.");
}

async function handleConnectUserApi() {
  clearErrors();
  setUserApiStatus("");
  setUserApiDeviceCode();

  if (!validateBaseUrlField()) {
    setStatus("Fix the highlighted fields and try again.", true);
    return;
  }

  setBusy(true);
  setUserApiStatus("Preparing secure login...");

  const targetProfileId = activeProfileId;
  try {
    const baseUrl = normalizeBaseUrl(fields.baseUrl.value);
    await ensureHostPermission(baseUrl);

    const capabilities = await checkUserApiVersion({ baseUrl });
    const clientId = ensureUserApiClientId();
    const nonce = randomHex(32);
    const { publicKeyPem, privateKey } = await generateUserApiKeyPair();
    let payload;

    if (capabilities.supportsDeviceCode) {
      const deviceRequest = await createUserApiDeviceRequest({
        baseUrl,
        applicationName: USER_API_APPLICATION_NAME,
        clientId,
        scopes: USER_API_SCOPES,
        nonce,
        publicKey: publicKeyPem
      });
      const authorizationUrl = deviceRequest.verification_uri_with_request || deviceRequest.verification_uri;
      const approval = typeof authorizationUrl === "string" ? URL.parse(authorizationUrl) : null;
      if (approval?.protocol !== "https:" || approval.origin !== new URL(baseUrl).origin) {
        throw new Error("The authorization address does not match this forum. Check the forum address.");
      }
      setUserApiDeviceCode(deviceRequest.user_code);
      window.open(approval.href, "_blank", "noopener");
      payload = await waitForDeviceApproval(baseUrl, deviceRequest);
    } else {
      const redirectUrl = getUserApiRedirectUrl();
      const params = new URLSearchParams({
        auth_redirect: redirectUrl,
        application_name: USER_API_APPLICATION_NAME,
        client_id: clientId,
        scopes: USER_API_SCOPES,
        nonce,
        public_key: publicKeyPem,
        padding: "oaep"
      });
      if (capabilities.version) {
        params.set("auth_api_version", capabilities.version);
      }

      setUserApiStatus("Waiting for authorization in browser...");
      const redirectResult = await chrome.identity.launchWebAuthFlow({
        url: `${baseUrl}/user-api-key/new?${params.toString()}`,
        interactive: true
      });
      if (!redirectResult) {
        throw new Error("Authorization did not return a callback URL.");
      }
      payload = new URL(redirectResult).searchParams.get("payload");
      if (!payload) {
        throw new Error("Authorization completed but no payload was returned.");
      }
    }

    setUserApiStatus("Authorization approved. Decrypting the returned credential...");
    let decrypted;
    try {
      decrypted = JSON.parse(await decryptUserApiPayload(payload, privateKey));
    } catch {
      // Parser errors can include part of the decrypted credential.
      throw new Error("Could not read the credential returned by Discourse. Try authorizing again.");
    }
    if (decrypted?.nonce !== nonce) {
      throw new Error("Received an invalid authorization payload (nonce mismatch).");
    }
    if (typeof decrypted.key !== "string" || !decrypted.key.trim()) {
      throw new Error("Authorization payload did not include a User API key.");
    }

    const credentials = {
      baseUrl,
      authMethod: AUTH_METHODS.USER_API,
      userApiKey: decrypted.key,
      userApiClientId: clientId
    };
    await saveConnection(targetProfileId, credentials);

    let username;
    try {
      username = await verifiedUsername(credentials);
    } catch (verifyError) {
      setUserApiStatus(`User API key saved. ${verifyError.message}`, true);
      setStatus("User API key saved, but verification failed.", true);
      return;
    }

    const versionSuffix = capabilities.version ? ` (API v${capabilities.version})` : "";
    setUserApiStatus(`Connected as @${username}${versionSuffix}.`);
    setStatus("Clip To Discourse is authorized and the credential is saved.");
  } catch (error) {
    const message = error.message || "User API authorization failed before Discourse returned a credential. Check site support and try again.";
    setUserApiStatus(message, true);
    setStatus(message, true);
  } finally {
    setUserApiDeviceCode();
    setBusy(false);
  }
}

async function handleRevokeUserApi() {
  clearErrors();
  setUserApiStatus("");

  if (!validateBaseUrlField()) {
    setStatus("Fix the highlighted fields and try again.", true);
    return;
  }

  const userApiKey = fields.userApiKey.value.trim();
  if (!userApiKey) {
    setUserApiStatus("There is no User API authorization to revoke.", true);
    setStatus("No User API authorization is stored.", true);
    return;
  }

  const confirmed = window.confirm("Revoke Clip To Discourse authorization for this profile?");
  if (!confirmed) {
    return;
  }

  setBusy(true);
  setUserApiStatus("Revoking key...");

  const targetProfileId = activeProfileId;
  try {
    const baseUrl = normalizeBaseUrl(fields.baseUrl.value);
    await ensureHostPermission(baseUrl);

    await revokeUserApiKey({
      baseUrl,
      userApiKey,
      userApiClientId: fields.userApiClientId.value.trim()
    });

    fields.userApiKey.value = "";
    await saveConnection(targetProfileId, {
      baseUrl,
      // Never silently switch posting to a stored administrator-issued key.
      authMethod: AUTH_METHODS.USER_API,
      userApiKey: "",
      userApiClientId: fields.userApiClientId.value.trim()
    });

    setUserApiStatus("Authorization revoked.");
    setStatus("Clip To Discourse authorization revoked.");
  } catch (error) {
    setUserApiStatus(error.message || "Failed to revoke User API key.", true);
    setStatus(error.message || "Failed to revoke User API key.", true);
  } finally {
    setBusy(false);
  }
}

function handleAuthMethodClick(event) {
  const authMethod = event.currentTarget.dataset.authMethod;
  setAuthMethod(authMethod);
  errors.apiUsername.textContent = "";
  errors.apiKey.textContent = "";
  setUserApiStatus("");
  setStatus("");
  updateSaveButtons();
}

// The background storage listener updates the toolbar for all profile changes.
async function handleProfileChange(selectedId) {
  if (!selectedId || selectedId === activeProfileId) {
    return;
  }
  closeProfileRenamePanel();
  closeProfileCreatePanel();
  closeProfileDeletePanel();
  setBusy(true);
  setStatus("Switching profile...");
  try {
    await setActiveProfile(selectedId);
    await loadSettings();
    setStatus("");
  } catch (error) {
    setStatus(error.message || "Could not switch profiles.", true);
  } finally {
    setBusy(false);
  }
}

function closeProfileRenamePanel() {
  profileRenamePanel.classList.add("hidden");
  renameProfileButton.setAttribute("aria-expanded", "false");
  profileNameInput.value = "";
  profileNameError.textContent = "";
}

function closeProfileCreatePanel() {
  profileCreatePanel.classList.add("hidden");
  addProfileButton.setAttribute("aria-expanded", "false");
  newProfileNameInput.value = "";
  newProfileNameError.textContent = "";
}

function closeProfileDeletePanel() {
  profileDeletePanel.classList.add("hidden");
  deleteProfileButton.setAttribute("aria-expanded", "false");
}

function handleAddProfile() {
  closeProfileRenamePanel();
  closeProfileDeletePanel();
  profileCreatePanel.classList.remove("hidden");
  addProfileButton.setAttribute("aria-expanded", "true");
  newProfileNameInput.focus();
}

function handleRenameProfile() {
  closeProfileCreatePanel();
  closeProfileDeletePanel();
  const activeProfile = profiles.find((profile) => profile.id === activeProfileId);
  profileNameInput.value = activeProfile?.name || "";
  profileRenamePanel.classList.remove("hidden");
  renameProfileButton.setAttribute("aria-expanded", "true");
  profileNameInput.focus();
  profileNameInput.select();
}

async function handleSaveProfileName() {
  const name = profileNameInput.value.trim();
  if (!name) {
    profileNameError.textContent = "Enter a profile name.";
    profileNameInput.focus();
    return;
  }
  setBusy(true);
  try {
    await updateProfile(activeProfileId, { name });
    closeProfileRenamePanel();
    renderProfiles();
    setStatus(`Profile renamed to "${name}".`);
  } catch (error) {
    profileNameError.textContent = error.message || "The profile could not be renamed.";
  } finally {
    setBusy(false);
  }
}

async function handleDuplicateProfile() {
  closeProfileRenamePanel();
  closeProfileCreatePanel();
  closeProfileDeletePanel();
  setBusy(true);
  setStatus("Duplicating profile...");
  try {
    const profile = await duplicateProfile(activeProfileId);
    await loadSettings();
    setStatus(`Profile duplicated as "${profile.name}".`);
  } catch (error) {
    setStatus(error.message || "The profile could not be duplicated.", true);
  } finally {
    setBusy(false);
  }
}

async function handleCreateProfile() {
  const name = newProfileNameInput.value.trim();
  if (!name) {
    newProfileNameError.textContent = "Enter a name for the new profile.";
    newProfileNameInput.focus();
    return;
  }

  setBusy(true);
  setStatus("Adding profile...");
  try {
    await addProfile({ name });
    closeProfileCreatePanel();
    await loadSettings();
    setStatus(`Profile "${name}" created.`);
  } catch (error) {
    newProfileNameError.textContent = error.message || "The profile could not be created.";
    setStatus(error.message || "The profile could not be created.", true);
  } finally {
    setBusy(false);
  }
}

function handleDeleteProfile() {
  if (profiles.length <= 1) {
    return;
  }

  closeProfileCreatePanel();
  closeProfileRenamePanel();
  const activeProfile = profiles.find((profile) => profile.id === activeProfileId);
  profileDeleteName.textContent = activeProfile?.name || "this profile";
  profileDeletePanel.classList.remove("hidden");
  deleteProfileButton.setAttribute("aria-expanded", "true");
  confirmDeleteProfileButton.focus();
}

// Delete the active profile and fall back to another one.
async function handleConfirmDeleteProfile() {
  setBusy(true);
  setStatus("Deleting profile...");
  try {
    await deleteProfile(activeProfileId);
    closeProfileDeletePanel();
    await loadSettings();
    setStatus("Profile deleted.");
  } catch (error) {
    setStatus(error.message || "The profile could not be deleted.", true);
  } finally {
    setBusy(false);
  }
}

// Wire up form actions after the DOM is ready.
form.addEventListener("submit", handleSubmit);
form.addEventListener("input", handleSettingsEdit);
form.addEventListener("change", handleSettingsEdit);
testButton.addEventListener("click", handleTestConnection);
profileList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-profile-id]");
  if (button) {
    handleProfileChange(button.dataset.profileId);
  }
});
addProfileButton.addEventListener("click", handleAddProfile);
renameProfileButton.addEventListener("click", handleRenameProfile);
duplicateProfileButton.addEventListener("click", handleDuplicateProfile);
deleteProfileButton.addEventListener("click", handleDeleteProfile);
saveProfileNameButton.addEventListener("click", handleSaveProfileName);
cancelRenameProfileButton.addEventListener("click", closeProfileRenamePanel);
createProfileButton.addEventListener("click", handleCreateProfile);
cancelAddProfileButton.addEventListener("click", closeProfileCreatePanel);
confirmDeleteProfileButton.addEventListener("click", handleConfirmDeleteProfile);
cancelDeleteProfileButton.addEventListener("click", closeProfileDeletePanel);
newProfileNameInput.addEventListener("input", () => {
  newProfileNameError.textContent = "";
});
newProfileNameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handleCreateProfile();
  } else if (event.key === "Escape") {
    closeProfileCreatePanel();
    addProfileButton.focus();
  }
});
profileNameInput.addEventListener("input", () => {
  profileNameError.textContent = "";
});
profileNameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handleSaveProfileName();
  } else if (event.key === "Escape") {
    closeProfileRenamePanel();
    renameProfileButton.focus();
  }
});
checkUserApiSupportButton.addEventListener("click", handleCheckUserApiSupport);
connectUserApiButton.addEventListener("click", handleConnectUserApi);
revokeUserApiButton.addEventListener("click", handleRevokeUserApi);
fields.defaultCategoryId.addEventListener("pointerdown", loadDefaultCategories);
fields.baseUrl.addEventListener("input", () => {
  // A saved credential or topic number belongs to its original forum.
  // Change the form only. Reloading Settings still restores the saved profile.
  const previousUrl = formBaseUrl;
  formBaseUrl = normalizeBaseUrl(fields.baseUrl.value);
  if (!previousUrl || previousUrl === formBaseUrl) return;
  const hadConnection = forumFields.some(field => field !== fields.userApiClientId && field.value);
  for (const field of forumFields) field.value = "";
  categoriesLoadedForProfileId = "";
  setDefaultCategoryOptions([]);
  if (!hadConnection) return;
  defaultCategoryStatus.textContent = "Connect this forum to load categories.";
  refreshUserApiControls();
  setStatus("Forum address changed. Reconnect and choose a destination, or reload to keep the saved settings.");
});
fields.baseUrl.addEventListener("input", resetDefaultTagSuggestions);
fields.theme.addEventListener("change", handleThemeChange);
authTabButtons.forEach((button) => {
  button.addEventListener("click", handleAuthMethodClick);
});

setExtensionVersion();
setUserApiRedirectUrl();
loadSettings().catch((error) => {
  setStatus(error.message || "Failed to load settings.", true);
});
