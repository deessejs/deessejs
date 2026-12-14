---
'@deessejs/drizzle-adapter': minor
'deesse': patch
---

Allow the Drizzle adapter to receive a static schema so adapter construction does not read the database client. The framework also accepts `API_BASE_URL` as the public origin when no explicit origin is configured.
