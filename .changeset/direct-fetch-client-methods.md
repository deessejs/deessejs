---
"@workspace/api": minor
---

Route web and app network calls through first-party client methods. Adds blog, catalogue and avatar upload methods to `@workspace/api/client/web`, and a session method on the new `@workspace/api/client/session` subpath. `WebClientOptions` replaces its `fetch` option with `requestInit`, so the package performs each request itself.
