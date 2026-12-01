# `@workspace/cache`

This private server-side package owns Upstash Redis client setup, cache operations, key namespaces, and reusable rate-limit construction. It is an internal workspace capability and must not be published or used by browser code.

Callers pass validated configuration explicitly. Do not read environment variables here. Cache values require an explicit TTL, keys include the application/environment namespace, and identifiers containing personal data are HMACed before use as Redis keys.

Keep route policy, identifiers, thresholds, HTTP/oRPC responses, and domain behavior in `packages/api`. Use Upstash's rate-limit SDK for counters; do not compose counters from separate reads and writes.

Use ESM `.js` relative imports, shared dependency versions from the root catalog, and focused unit tests with controlled clients. Provider timeouts and Redis failures are represented as fail-open rate-limit results for the API composition layer to log.
