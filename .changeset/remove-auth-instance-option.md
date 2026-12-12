---
"deesse": major
---

Breaking: `DeesseInstance` and `createDeesse()` take Better Auth options as `TAuth` instead of a Better Auth server instance, so the framework composes its own instance. The `authInstance` option of `createDeesse()` is removed; passing it is a type error.
