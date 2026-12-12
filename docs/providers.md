# Provider adapter guide

Providers are built-in, reviewed scripts packaged with the extension. No external plugin loading or dynamic network code is required. The service worker uses `providers/registry.js` to choose an adapter. Chrome injects `core/page.js` and the selected adapter in that order and in the same execution world. The adapter supplies a normalized conversation to the page-side runner; the runner handles formatting, filenames, status and downloads.

## Adapter contract

Each provider script is a classic JavaScript IIFE (not an ES module). Retrieve the runner from the shared symbol, then invoke it with an async extraction function. The extractor must return only data needed for the transcript, not authentication information.

```js
(() => {
  const run = globalThis[Symbol.for('quick-markdown-exporter.run.v1')];
  void run(async ({ update }) => {
    update('Reading saved conversation…');
    // Implement provider-specific retrieval and normalization here.
    // This example shows the shape only; do not ship placeholder exports.
    return {
      title: 'Example',
      messages: [
        { role: 'user', markdown: 'Hello' },
        { role: 'assistant', markdown: 'Hi', attachments: ['example.txt'] }
      ],
      warnings: ['Example only; not a real conversation.']
    };
  });
})();
```

The normalized model:

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | string | Conversation title |
| `messages` | array | Ordered messages along the chosen conversation |
| `messages[].role` | `'user'` or `'assistant'` | Visible speaker role |
| `messages[].markdown` | string | Body in Markdown (prefer provider's original text) |
| `messages[].attachments` | optional string array | Attachment display names only |
| `warnings` | optional string array | Incompleteness, uncertain branch selection, or limitations |
| `nodeCount` | optional integer | Count of traversed nodes, only when a provider has a tree |

Throw a short, user-safe `Error` if export fails. Never include credentials, raw response bodies, or private conversation text in errors. Use `update()` for generic progress only.

## Registry

Create `extension/providers/<provider>.js`, then add an entry to the registry:

```js
{
  id: 'example',
  name: 'Example AI',
  matches: url => url.hostname === 'example.com' && /^\/chat\/[^/]+$/.test(url.pathname),
  script: 'providers/example.js',
  world: 'ISOLATED'
}
```

Use exact HTTPS hosts and actual conversation paths. Recheck the origin inside your adapter before requesting data. Prefer `ISOLATED`; use `MAIN` only if the provider requires it and document the reason. Keep provider requests scoped to the selected conversation and authorized origins. Do not return tokens or transcripts from `executeScript` to the service worker. Do not introduce background access.

## Tests

Use `tests/page.test.js` as a reference for synthetic fixtures and a mocked browser page. Add tests for provider matching, normal and long conversations, formatting, partial results, auth failures, and unsupported URLs. The shared runner can be tested without any provider-specific code.

Document what you verified manually, which features are unsupported, and whether the adapter is subject to undocumented endpoint or UI changes. Do not claim full history support if only the visible DOM has been exported.
