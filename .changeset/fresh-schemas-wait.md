---
'@deessejs/drizzle-adapter': minor
'deesse': patch
---

Allow the Drizzle adapter to receive a static schema so lazy database clients stay untouched during adapter construction. The first-party Deesse configuration now uses a plain object with the native adapter, and runtime, auth, and plugin initialization waits until the framework is first used.
