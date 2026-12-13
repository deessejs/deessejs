---
"deesse": major
---

Breaking: `DeesseInstance` and `createDeesse()` take Better Auth options as `TAuth` instead of a Better Auth server instance, so the framework composes its own instance. The `authInstance` option of `createDeesse()` is removed; passing it is a type error. `auth.plugins` is removed: list Better Auth plugins through framework plugins in `plugins`, and enable the Next.js cookie integration with `auth.nextCookies`.
