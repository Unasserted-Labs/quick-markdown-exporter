# Security

Please report suspected security vulnerabilities privately using GitHub's **Security → Report a vulnerability** feature if available. If private reporting is not enabled, open an issue requesting a private contact channel without posting vulnerability details or sensitive data.

Never include real session tokens, cookies, account identifiers, private chat transcripts, or live authenticated request captures in issues, PRs, tests, or logs.

## Design constraints

- User-triggered export of the currently selected conversation only.
- No persistent host permissions, bulk collection, remote code, analytics, or backend.
- Authentication information remains within the relevant provider's page-side adapter and is never persisted or sent to an unrelated origin.
- The ChatGPT integration runs in the page's `MAIN` world to retain the original session behavior. Page scripts share this environment and can interfere with execution. Other providers should prefer `ISOLATED` where compatible.
- The integration relies on unofficial endpoints. It must fail visibly rather than silently retry restricted requests or claim missing content is complete.

Only the latest release is maintained. The extension is supplied without warranty under the MIT license.
