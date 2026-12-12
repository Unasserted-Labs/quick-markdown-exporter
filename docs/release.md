# Release and Chrome Web Store

## Local verification

- Run `npm test` with Node.js 22+.
- Load `extension/` in Chrome with Developer mode. Verify a normal saved ChatGPT chat, a long chat, a project chat, an edited/branched chat, and a signed-out or unsupported page. Compare exported text to the selected branch, including early messages, code, tables, and attachment names. Confirm the toolbar and shortcut work. Check Chrome's Downloads panel and the extension's error panel.
- Inspect network activity with a test account: the ChatGPT adapter should make two requests to `chatgpt.com`, not other origins. Do not share captures containing real credentials.
- Verify the permissions are still `activeTab` and `scripting`.

The automated tests use synthetic responses. They do not prove that the provider's live API still behaves as expected.

## Version and package

Update `extension/manifest.json` and `package.json` to the same version. Update `CHANGELOG.md`. Run:

```sh
npm test
python3 scripts/package.py
```

Use `py -3 scripts/package.py` on Windows. The script produces `dist/quick-markdown-exporter-v<version>.zip`; it includes only extension files, with `manifest.json` at the archive root. Extract it into an empty directory and verify it can be loaded unpacked.

CI checks tests and builds the ZIP. Pushing a matching `v<version>` tag runs the release workflow, tests again, packages the extension, and creates a GitHub release with the ZIP attached. No Chrome Web Store credentials are required by these workflows. Chrome Web Store submission remains manual.

## Chrome Web Store submission

1. Register a developer account and open the [developer dashboard](https://chrome.google.com/webstore/devconsole).
2. Create a new item and upload the packaged extension ZIP, **not** the repository ZIP.
3. Add a description, screenshots from an actual export, and any required listing images. Do not use provider logos as the extension identity or imply official affiliation.
4. Complete the current privacy and permission disclosures accurately. See `PRIVACY.md` and `chrome-web-store.md` for a starting draft. Publish the privacy policy at a public URL you control (a public repository's policy page is a possible starting point, subject to the store's current requirements).
5. Select public or unlisted visibility, submit for review, and address any reviewer feedback. Store approval is not guaranteed. The ChatGPT adapter is unofficial and relies on undocumented authenticated endpoints; provider terms still apply.
6. After publication, add the verified store installation URL to `README.md`. Enable GitHub private vulnerability reporting before inviting public contributions.
