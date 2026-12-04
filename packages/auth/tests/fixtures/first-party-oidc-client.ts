/**
 * Synthetic local-only OIDC client policy for contract tests.
 * This fixture is never registered against a running or deployed service.
 */
export const FIRST_PARTY_OIDC_CLIENT_FIXTURE = {
  client_name: "DeesseJS first-party POC (local only)",
  redirect_uris: ["http://127.0.0.1:4173/oidc/callback"],
  grant_types: ["authorization_code"],
  response_types: ["code"],
  token_endpoint_auth_method: "none",
  require_pkce: true,
  scope: "openid",
  subject_type: "public",
  resources: [],
  skip_consent: false,
} as const
