# Chrome Web Store listing draft

This is a starting draft, not a submitted listing. Verify current questionnaire wording, data disclosures, artwork requirements and provider terms at submission time. Supply your own publisher identity, contact email, privacy policy URL and real screenshots.

## Name

Quick Markdown Exporter

## Short description

Export saved AI conversations to Markdown in one click. Local-first, no accounts or servers.

## Description

Your AI conversations should be useful outside the chat window.

Quick Markdown Exporter saves a conversation to a local Markdown file. Keep your work, carry a long conversation into a new chat, or bring several research discussions together.

- One click from the toolbar, or Alt+Shift+M.
- Exports available stored user and assistant messages along the selected ChatGPT conversation branch, including long conversations.
- Preserves supported Markdown formatting and attachment names.
- No extension account, backend, telemetry or subscriptions.
- Open source; community contributions for more AI providers are welcome.

Currently supports saved ChatGPT conversations. Claude, Gemini, Grok and other providers are not yet implemented. The extension is independent and unofficial, and uses an undocumented ChatGPT integration that may change. Attachments are not downloaded as separate files.

## Single purpose

User-initiated export of a saved AI conversation from the active tab as a local Markdown file.

## Permission justification

- `activeTab`: identifies and grants temporary access to the tab the user selected for export, only after the user invokes the extension.
- `scripting`: injects bundled export code into that tab to retrieve the selected conversation, format the transcript, show progress and initiate the local download.

## Data-use disclosure notes

The extension processes website content, potentially personal information contained in conversations, the active tab URL, and authentication information (the current ChatGPT session access token/account identifier). The ChatGPT adapter uses the authentication information solely to read the selected conversation from the same provider. The extension does not persist those credentials or send them to third parties; the transcript is downloaded locally. The extension has no servers or analytics. Answer the store's actual data categories and processing questions accurately; do not equate no backend collection with no sensitive-data handling.

## Reviewer test steps

Sign in to ChatGPT, open a saved conversation, and click the extension toolbar icon. The on-page status should report a Markdown download request. Inspect the local file and compare it to the selected conversation branch. The adapter relies on the user's existing session and cannot export conversations the user cannot access. Temporary chats and unsupported pages may not work. No separate extension credentials are required.
