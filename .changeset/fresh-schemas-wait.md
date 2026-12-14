---
'@deessejs/drizzle-adapter': minor
'deesse': patch
---

Allow the Drizzle adapter to receive a static schema so lazy database clients stay untouched during adapter construction. Deesse also resolves accessor-backed object configuration on first runtime access while preserving ordinary eager construction.
