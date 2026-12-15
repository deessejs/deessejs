---
'@deessejs/drizzle-adapter': minor
'deesse': patch
---

Allow the Drizzle adapter to receive a static schema so adapter construction does not read the database client. Environment-dependent Deesse configuration failures, such as a missing public origin or MCP resource, now reject `auth.$context` during Better Auth initialization instead of throwing while the runtime is composed.
