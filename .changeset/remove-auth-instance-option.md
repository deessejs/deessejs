---
"deesse": major
---

Remove the `authInstance` option from `createDeesse()`. Deesse always composes its own Better Auth instance from the `auth` options, so `runtime.auth` has the framework-composed type. Passing `authInstance` is now a type error, and an application that uses Better Auth on its own can still construct a separate instance with `betterAuth()`.
