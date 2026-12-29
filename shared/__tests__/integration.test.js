// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { afterEach, describe, expect, it, vi } from "vitest";
import { buildMarkdown, applyTitleTemplate } from "../markdown.js";
import { buildPayload } from "../payload.js";
import {
  checkUserApiVersion,
  createUserApiDeviceRequest,
  createPost,
  getTopicTitle,
  listCategories,
  listTags,
  pollUserApiDeviceRequest,
  revokeUserApiKey,
  testConnection,
  TransientForumError
} from "../discourse.js";
import { AUTH_METHODS, CLIP_STYLES, DESTINATIONS, MAX_TITLE_LENGTH } from "../constants.js";

describe("integration", () => {
  const forum = { baseUrl: "https://forum.example.com", userApiKey: "test-only", deviceCode: "device" };
  const forumRequests = [
    checkUserApiVersion, createUserApiDeviceRequest, pollUserApiDeviceRequest,
    revokeUserApiKey, testConnection, listCategories, listTags, createPost,
    (profile) => getTopicTitle(profile, 42)
  ];

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("blocks HTTP before any forum request, including User API approval and revocation", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const profile = { baseUrl: "HTTP://forum.example", userApiKey: "test-only" };
    for (const request of forumRequests) {
      await expect(request(profile)).rejects.toThrow(/HTTPS/);
    }
    await expect(createPost({ baseUrl: profile.baseUrl, apiUsername: "sample", apiKey: "test-only" }))
      .rejects.toThrow(/HTTPS/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("only shows the requested topic's title from the configured forum", async () => {
    const profile = { baseUrl: "https://forum.example/community", userApiKey: "test-only" };
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ id: 42, title: "Reading list" }) }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getTopicTitle(profile, 42)).toBe("Reading list");
    expect(fetchMock).toHaveBeenCalledWith("https://forum.example/community/t/42.json", expect.objectContaining({
      redirect: "error", headers: { "User-Api-Key": "test-only" }
    }));
    expect(await getTopicTitle(profile, 43)).toBe("");
    fetchMock.mockResolvedValueOnce({ ok: false });
    expect(await getTopicTitle(profile, 42)).toBe("");
  });

  it("posts a new topic payload", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 1 })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const raw = buildMarkdown({
      title: "Example",
      url: "https://example.com",
      clipStyle: CLIP_STYLES.TITLE_URL
    });

    const payload = buildPayload({
      destination: DESTINATIONS.NEW_TOPIC,
      title: "Clip: Example",
      categoryId: "12",
      raw
    });

    await createPost({
      baseUrl: "https://forum.example.com",
      apiUsername: "user",
      apiKey: "key",
      payload
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/posts.json");
    expect(options.method).toBe("POST");
    expect(options.headers["Api-Key"]).toBe("key");
    expect(options.headers["Api-Username"]).toBe("user");
    expect(JSON.parse(options.body)).toEqual(payload);
  });

  it("posts a reply payload", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 2 })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const raw = buildMarkdown({
      title: "Example",
      url: "https://example.com",
      clipStyle: CLIP_STYLES.TITLE_URL
    });

    const payload = buildPayload({
      destination: DESTINATIONS.APPEND_TOPIC,
      topicId: "42",
      raw
    });

    await createPost({
      baseUrl: "https://forum.example.com",
      apiUsername: "user",
      apiKey: "key",
      payload
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/posts.json");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual(payload);
  });

  it("posts with User API headers when profile uses User API auth", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 3 })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const raw = buildMarkdown({
      title: "Example",
      url: "https://example.com",
      clipStyle: CLIP_STYLES.TITLE_URL
    });

    const payload = buildPayload({
      destination: DESTINATIONS.NEW_TOPIC,
      title: "Clip: Example",
      categoryId: "12",
      raw
    });

    await createPost({
      baseUrl: "https://forum.example.com",
      authMethod: AUTH_METHODS.USER_API,
      userApiKey: "user-key",
      userApiClientId: "client-123",
      payload
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers["User-Api-Key"]).toBe("user-key");
    expect(options.headers["User-Api-Client-Id"]).toBe("client-123");
    expect(options.headers["Api-Key"]).toBeUndefined();
  });

  it("treats a 2xx response without a JSON body as success", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError("Unexpected token < in JSON");
      }
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await createPost({
      baseUrl: "https://forum.example.com",
      apiUsername: "user",
      apiKey: "key",
      payload: { title: "Clip: Example", raw: "body" }
    });

    expect(result).toEqual({});
    expect(result.topic_id).toBeUndefined();
  });

  it("checks user api capabilities with HEAD request", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({
        "Auth-Api-Version": "4",
        "Auth-Api-Device-Code": "true"
      })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const capabilities = await checkUserApiVersion({ baseUrl: "https://forum.example.com" });

    expect(capabilities).toEqual({ version: "4", supportsDeviceCode: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/user-api-key/new");
    expect(options.method).toBe("HEAD");
  });

  it("creates a User API device authorization request", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        device_code: "device-secret",
        user_code: "ABCD-EFGH",
        verification_uri: "https://forum.example.com/user-api-key/activate",
        verification_uri_with_request: "https://forum.example.com/user-api-key/activate?request=token",
        expires_in: 600,
        interval: 5
      })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await createUserApiDeviceRequest({
      baseUrl: "https://forum.example.com",
      applicationName: "Clip To Discourse",
      clientId: "client-123",
      scopes: "read,write",
      nonce: "nonce-123",
      publicKey: "PUBLIC KEY"
    });

    expect(result.user_code).toBe("ABCD-EFGH");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/user-api-key/device.json");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      application_name: "Clip To Discourse",
      client_id: "client-123",
      scopes: "read,write",
      nonce: "nonce-123",
      public_key: "PUBLIC KEY",
      padding: "oaep"
    });
  });

  it("polls a User API device authorization request", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ status: "authorized", payload: "encrypted" })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await pollUserApiDeviceRequest({
      baseUrl: "https://forum.example.com",
      deviceCode: "device-secret"
    });

    expect(result).toEqual({ status: "authorized", payload: "encrypted" });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/user-api-key/device/poll.json");
    expect(JSON.parse(options.body)).toEqual({ device_code: "device-secret" });
  });

  it.each(["invalid", -1, 2 ** 31])("rejects an invalid device polling interval of %s seconds", async (interval) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      device_code: "device", user_code: "ABCD", verification_uri: "https://forum.example.com/activate", interval
    })));
    await expect(createUserApiDeviceRequest(forum)).rejects.toThrow(/invalid device authorization details/);
  });

  it("allows device polling to recover from a lost connection before or during a response", async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ ok: true, json: vi.fn().mockRejectedValue(new TypeError("Connection lost")) });
    vi.stubGlobal("fetch", fetchMock);
    await expect(pollUserApiDeviceRequest(forum)).rejects.toBeInstanceOf(TransientForumError);
    await expect(pollUserApiDeviceRequest(forum)).rejects.toBeInstanceOf(TransientForumError);
  });

  it.each([408, 429, 503])("allows device polling to retry HTTP %i", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status })));
    await expect(pollUserApiDeviceRequest(forum)).rejects.toBeInstanceOf(TransientForumError);
  });

  it("stops device polling on expiry", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 410 })));
    await expect(pollUserApiDeviceRequest(forum)).rejects.not.toBeInstanceOf(TransientForumError);
  });

  it("reports missing credentials when authorization succeeds without a payload", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ status: "authorized" })));
    await expect(pollUserApiDeviceRequest(forum)).rejects.toThrow(/did not return a credential/);
  });

  it("throws a clear error when the User API endpoint returns 404", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 404,
      headers: new Headers(),
      json: async () => ({}),
      text: async () => ""
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      checkUserApiVersion({ baseUrl: "https://forum.example.com" })
    ).rejects.toThrow(/does not support the User API key flow/);
  });

  it("explains how to resolve insufficient User API scopes", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 403,
      statusText: "Forbidden",
      json: async () => ({ errors: ["Requested scopes are not permitted"] })
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createUserApiDeviceRequest({
      baseUrl: "https://forum.example.com",
      applicationName: "Clip To Discourse",
      clientId: "client-123",
      scopes: "read,write",
      nonce: "nonce-123",
      publicKey: "PUBLIC KEY"
    })).rejects.toThrow(/enable both read and write.*Server response: Requested scopes are not permitted/);
  });

  it("hits /session/current.json and returns the resolved username", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ current_user: { username: "marcusbaw" } })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await testConnection({
      baseUrl: "https://forum.example.com",
      apiUsername: "marcusbaw",
      apiKey: "key"
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/session/current.json");
    expect(result.username).toBe("marcusbaw");
  });

  it("lists visible categories and labels subcategories with their parent", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        categories: [
          null,
          { id: 3, name: {} },
          { id: 2, name: "Support", parent_category_id: 1 },
          { id: 1, name: "Community" },
          { id: 3, name: "Announcements" }
        ]
      })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const categories = await listCategories({
      baseUrl: "https://forum.example.com",
      authMethod: AUTH_METHODS.USER_API,
      userApiKey: "user-key",
      userApiClientId: "client-123"
    });

    expect(categories).toEqual([
      { id: 3, name: "Announcements" },
      { id: 1, name: "Community" },
      { id: 2, name: "Community / Support" }
    ]);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/site.json");
    expect(options.headers["User-Api-Key"]).toBe("user-key");
  });

  it("lists plain and grouped tags by usage and omits message-only tags", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        tags: [
          { id: "bug", count: 2 },
          { text: "feature", count: 5 },
          null,
          { id: 2, name: "private", count: 100, pm_only: true }
        ],
        extras: { tag_groups: [{ tags: [{ id: 3, name: "chore", count: 5 }] }] }
      })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const tags = await listTags({
      baseUrl: "https://forum.example.com",
      authMethod: AUTH_METHODS.USER_API,
      userApiKey: "user-key",
      userApiClientId: "client-123"
    });

    expect(tags).toEqual(["chore", "feature", "bug"]);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/tags.json");
    expect(options.headers["User-Api-Key"]).toBe("user-key");
    expect(options.redirect).toBe("error");
  });

  it("throws when the tag response shape is unexpected", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({})
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(listTags({
      baseUrl: "https://forum.example.com",
      apiUsername: "user",
      apiKey: "key"
    })).rejects.toThrow("unexpected tag response");
  });

  it("explains network failures for every forum request", async () => {
    const cause = new TypeError("Failed to fetch");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(cause));
    for (const request of forumRequests) {
      await expect(request(forum)).rejects.toMatchObject({
        message: expect.stringMatching(/^Could not reach the forum\..*network connection.*forum address in Settings/),
        cause
      });
    }
  });

  it("preserves cancellation before the forum responds", async () => {
    const abort = new DOMException("The operation was aborted.", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abort));
    await expect(listTags(forum)).rejects.toBe(abort);
  });

  it.each([200, 401])("preserves cancellation while reading an HTTP %i response", async (status) => {
    const abort = new DOMException("The operation was aborted.", "AbortError");
    const stream = new ReadableStream({ start(controller) { controller.error(abort); } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(stream, { status })));
    await expect(listTags(forum)).rejects.toBe(abort);
  });

  it.each([
    ["testing the connection", testConnection],
    ["loading categories", listCategories],
    ["loading tags", listTags],
    ["starting authorization", createUserApiDeviceRequest],
    ["checking authorization", pollUserApiDeviceRequest],
    ["looking up the topic", (profile) => getTopicTitle(profile, 42)]
  ])("explains unexpected responses while %s", async (operation, request) => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response("<html>Sign in</html>"))
      .mockResolvedValueOnce(Response.json(null)));
    await expect(request(forum)).rejects.toMatchObject({
      message: expect.stringContaining(`while ${operation}. Check the forum address in Settings`),
      cause: expect.any(SyntaxError)
    });
    await expect(request(forum)).rejects.toThrow(/Check the forum address in Settings/);
  });

  it("uses the HTTP status when a failed request returns a login page", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Sign in</html>", { status: 401 })));
    await expect(testConnection(forum)).rejects.toThrow(/rejected the stored credential.*HTTP 401$/);
  });

  it("returns an empty username when the response shape is unexpected", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({})
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await testConnection({
      baseUrl: "https://forum.example.com",
      authMethod: AUTH_METHODS.USER_API,
      userApiKey: "user-key",
      userApiClientId: "client-123"
    });

    expect(result.username).toBe("");
    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers["User-Api-Key"]).toBe("user-key");
    expect(options.headers["User-Api-Client-Id"]).toBe("client-123");
  });

  it("revokes user api key with user api headers", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      headers: new Headers(),
      json: async () => ({ success: true })
    }));
    vi.stubGlobal("fetch", fetchMock);

    await revokeUserApiKey({
      baseUrl: "https://forum.example.com",
      userApiKey: "user-key",
      userApiClientId: "client-123"
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://forum.example.com/user-api-key/revoke");
    expect(options.redirect).toBe("error");
    expect(options.method).toBe("POST");
    expect(options.headers["User-Api-Key"]).toBe("user-key");
    expect(options.headers["User-Api-Client-Id"]).toBe("client-123");
  });

  it("truncates long titles after applying template", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 4 })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const longPageTitle = "A".repeat(255);
    const topicTitle = applyTitleTemplate(null, longPageTitle);
    
    expect(topicTitle.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);

    const raw = buildMarkdown({
      title: longPageTitle,
      url: "https://example.com",
      clipStyle: CLIP_STYLES.TITLE_URL
    });

    const payload = buildPayload({
      destination: DESTINATIONS.NEW_TOPIC,
      title: topicTitle,
      categoryId: "12",
      raw
    });

    expect(payload.title.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);

    await createPost({
      baseUrl: "https://forum.example.com",
      apiUsername: "user",
      apiKey: "key",
      payload
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    const sentPayload = JSON.parse(options.body);
    expect(sentPayload.title.length).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
  });
});
