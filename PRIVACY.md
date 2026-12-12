# Privacy Policy

Quick Markdown Exporter is a local-first browser extension for user-initiated downloads of saved AI conversations as Markdown. This policy applies to the extension in this repository, version 1.1.0.

## Data accessed and purpose

When you click the toolbar icon or invoke the keyboard shortcut, the extension checks the URL of the active tab to select the provider. The ChatGPT adapter reads the signed-in session, including its access token and account identifier (if available), to request the stored conversation at the current URL. It processes the response locally to reconstruct the selected branch, extract supported message content and format the Markdown download. It reads project identifiers from the conversation URL when needed for that request.

The adapter uses authentication information solely for the selected export. It makes requests to `https://chatgpt.com`, using the user's existing browser session. It does not ask for login credentials or API keys. Access tokens are temporary in page memory and are not written to files, stored by the extension, logged, transmitted to another origin, or passed to the extension's service worker.

## Collection, storage and sharing

The extension has no backend or telemetry, and its maintainers do not receive your conversations, browsing activity, or authentication information. It does not sell data, use data for advertising, build profiles, or use exported conversations for model training. It does not automatically collect other tabs or histories.

The browser saves the requested Markdown file locally. It may contain personal information from your conversation, including attachment names. The extension does not control what you do with that file, whether your Downloads folder is synced, or how your browser stores its own session and download history. You can delete the file through your operating system.

The AI provider continues to receive its own authenticated requests and handles data according to its own privacy policy. This extension is not affiliated with that provider.

## Permissions

- `activeTab`: temporary access to the selected tab when the user invokes the extension.
- `scripting`: injects the shared export runner and the appropriate provider adapter into that tab. No persistent host permissions or automatic content scripts are requested.

## Changes and contact

Privacy-affecting changes must be documented with their corresponding release. If you have a privacy question, contact the maintainers via the repository's Issues page; do not post private conversations, authentication data, or other sensitive information. For security vulnerabilities, use the private reporting instructions in [SECURITY.md](SECURITY.md).
