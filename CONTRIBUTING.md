# Contributing

Contributions are welcome, especially support for additional AI conversation providers. Keep the extension small, auditable, local-first, and focused on exporting a single conversation to Markdown.

## Development

1. Fork or clone the repository.
2. Run `npm test` with Node.js 22 or newer; no dependency installation is needed.
3. Open `chrome://extensions`, enable Developer mode, and load `extension/` unpacked.
4. Make changes in a branch. Reload the extension and the test page before manual verification.
5. Open a PR describing the provider, supported URL patterns, retrieval method, execution world, tested behavior, and known limitations.

## Add a provider

Read [docs/providers.md](docs/providers.md). Implement a site-specific adapter, register it, and add sanitized fixtures and regression tests. Open an issue first if a provider needs new permissions, a dependency, or a substantial architecture change.

A provider should export the complete available selected conversation rather than only the viewport when a reliable method exists. If it cannot establish completeness, it must include a warning in the output. Preserve original Markdown when available. Do not silently drop known available user-visible messages, scrape other tabs, automate bulk requests, transmit conversations or credentials to third parties, bypass access restrictions, or add remote code.

## Pull request checklist

- The provider works only after an explicit action on a matching HTTPS conversation URL.
- Tests use synthetic or thoroughly sanitized content and contain no real user/session data.
- Normal conversations, long conversations, formatting, missing data, and error responses have been considered.
- Any known limitations and privacy changes are documented.
- `npm test` passes; manually verify on the relevant site where possible.

By submitting a contribution, you agree to license it under the project's MIT license and confirm you have the right to contribute it.
