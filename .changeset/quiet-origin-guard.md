---
'deesse': patch
---

Test-only change: the architecture guard no longer rejects the `publicOrigin` key in the first-party Deesse composition. The validated `API_BASE_URL` is still passed as the public origin, and the lazy accessor guard is unchanged. No runtime behaviour changes.
