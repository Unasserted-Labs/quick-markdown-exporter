# Quick Markdown Exporter

**Take your AI conversations anywhere.**

A small, open-source Chrome extension that downloads a saved AI conversation as Markdown in one click. Continue a long discussion in a fresh chat, bring separate research conversations together, or keep a local archive of your work.

No extension accounts. No servers. No analytics. No runtime dependencies.

## Supported providers

| Provider | Status |
| --- | --- |
| ChatGPT | Implemented (saved conversations, including project chats) |
| Claude | Contributions welcome |
| Gemini | Contributions welcome |
| Grok | Contributions welcome |
| Other AI chat platforms | Contributions welcome |

ChatGPT exports the stored, selected conversation branch rather than scraping the currently rendered page. That means the beginning of a long conversation does not need to be loaded in the browser. It preserves the available user/assistant text, including Markdown code blocks, tables and links, and lists attachment names when available.

## Install

The Chrome Web Store listing is not yet available. Until it is published:

1. Download and extract a release ZIP (or clone this repository).
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** and select **Load unpacked**.
4. For a source checkout, select the `extension/` directory. For an extracted release ZIP, select the directory containing `manifest.json`.
5. Pin Quick Markdown Exporter from Chrome's extensions menu.

No npm install or build is needed to load the extension.

## Use

Open a saved conversation, then click the extension's toolbar icon or press **Alt+Shift+M**. A small on-page status message reports progress and Chrome downloads a `.md` file.

You can change the shortcut at `chrome://extensions/shortcuts`. To continue a conversation, attach its Markdown file to a new chat and ask the model to use it as context. To synthesize separate research conversations, attach their files together. The files preserve a transcript, not the model's internal state; the destination model's context and attachment limits still apply.

## Contribute

Adding another provider should require one adapter, one registry entry, and tests. The shared runner handles status, Markdown formatting and local downloads. Start with [CONTRIBUTING.md](CONTRIBUTING.md), then see [the provider guide](docs/providers.md).

```text
extension/
  manifest.json
  background.js
  core/page.js              # Shared formatter, status and local download
  providers/registry.js     # URL routing and execution world
  providers/chatgpt.js      # ChatGPT retrieval and normalization
  icons/
tests/                       # Synthetic fixtures and mocked regression tests
scripts/package.py           # Chrome Web Store-ready ZIP packaging
.github/workflows/          # CI and tagged releases
```

Run tests with Node.js 22 or newer:

```sh
npm test
```

To build the uploadable ZIP, use Python 3:

```sh
python3 scripts/package.py
```

On Windows, use `py -3 scripts/package.py`. The ZIP is written to `dist/` with `manifest.json` at its root. See [release instructions](docs/release.md) for versioning and publication.

## Privacy and limitations

- The extension requests only `activeTab` and `scripting`. It reads a supported tab only when explicitly invoked by its toolbar action or shortcut.
- The ChatGPT adapter makes two same-origin requests using the existing signed-in session. Its temporary access token is not stored, logged, exported, or passed to the extension's background worker.
- The integration is unofficial and depends on undocumented endpoints, which can change. Use is subject to the provider's terms. There is no affiliation with or endorsement by any AI provider.
- The export includes available visible user/assistant messages on the selected stored branch, not every alternative branch, hidden message, or internal tool output. Unrecognized content types may be omitted. Attachments are represented by names/placeholders, not downloaded binaries. Citations or interactive UI may not reproduce as rendered on the website.
- If the selected node is unavailable or the tree is malformed, the exporter annotates the output. A successful download request does not guarantee the browser wrote the file or that the provider returned every message. Temporary/unsaved chats may not be available.
- Exported files can contain sensitive conversation text. Store and share them appropriately.

Read the [privacy policy](PRIVACY.md) and [security policy](SECURITY.md) for details.

## License

[MIT](LICENSE).
