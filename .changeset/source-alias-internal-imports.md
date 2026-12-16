---
"@deessejs/cli": patch
"create-deesse-app": patch
deesse: patch
"@deessejs/drizzle-adapter": patch
"@deessejs/ui": patch
---

Use workspace-local `@/` aliases for internal imports while keeping emitted package imports resolvable without consumer alias configuration. The Drizzle schema CLI now supports `-h` and `--help` before config validation. Deesse accepts compatible React 19.3 patch releases.
