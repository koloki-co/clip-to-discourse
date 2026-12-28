<!-- SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Install Clip To Discourse

The Chrome Web Store keeps Clip To Discourse up to date automatically in desktop Chrome 127 or later, Brave and Microsoft Edge.

[![Available in the Chrome Web Store](images/chrome-web-store-badge.png)](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi){ .store-badge }

## Add the extension

- **Chrome and Brave:** Choose **Add to Chrome** or **Add to Brave**.
- **Microsoft Edge:** Choose **Get extension** or **Get** on the same store page. If [Edge asks to allow extensions from other stores](https://support.microsoft.com/en-us/microsoft-edge/add-turn-off-or-remove-extensions-in-microsoft-edge-9c0ec68c-2fbc-2f2c-9ff0-bdc76f46b026), choose **Allow**.

Review the permissions and choose **Add extension**. Open **Extensions** beside the address bar and pin **Clip To Discourse**. In Edge, choose **Show in toolbar**.

Try [your first clip](README.md) on an ordinary web page. Browsers block clipping on the store page itself.

## Install the ZIP from GitHub

You can also load the [latest GitHub release](https://github.com/koloki-co/clip-to-discourse/releases/latest) unpacked in Chrome, Brave or Edge. Unpacked copies **do not update automatically** and keep their own profiles and forum connections.

1. Download [clip-to-discourse-extension.zip](https://github.com/koloki-co/clip-to-discourse/releases/latest/download/clip-to-discourse-extension.zip) from the release assets. Skip the **Source code** archives.
2. Extract the ZIP into a folder you can leave in place.
3. Enter `chrome://extensions`, `brave://extensions` or `edge://extensions` in the address bar.
4. Turn on **Developer mode**, choose **Load unpacked** and select the extracted folder containing `manifest.json`.

To update, replace the files in that same folder with the contents of the new release ZIP. Open the extensions page, choose **Reload** for Clip To Discourse and check the version in the popup.

If your organisation manages your browser and blocks installation, ask your administrator. For help after installing, see [Help with clipping](help.md).
