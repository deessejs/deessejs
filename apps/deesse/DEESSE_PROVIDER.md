# Sign in with Deesse

`deesse/plugins/deesse-auth` exports an opt-in `deesseProvider` helper for an existing Better Auth configuration. It adds Better Auth's Generic OAuth/OIDC provider using the fixed Deesse issuer and requests only `openid email`. It does not create another Better Auth server, change framework defaults, or replace host-wide account-linking settings.

```ts
import { betterAuth } from "better-auth"
import { deesseProvider } from "deesse/plugins/deesse-auth"

const clientId = process.env.DEESSE_CLIENT_ID
if (!clientId) throw new Error("DEESSE_CLIENT_ID is required")

const options = deesseProvider(
  {
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    // Keep the host's existing options and plugins here.
  },
  { clientId },
)

export const auth = betterAuth(options)
```

For the Better Auth configuration, retain the provider-scoped `user.validateUserInfo` guard returned by this helper. It rejects missing or unverified Deesse email claims before account provisioning and rejects `link-account`, including an existing-email collision. Provider identity uses the stable subject from an ID token whose issuer equals the fixed Deesse issuer. Better Auth's authorization-code callback path verifies the ID token before calling its account-subject callback; that callback only decodes the verified token to enforce exact issuer and subject equality. It does not implement token verification.

Do not add `deesse` to Better Auth `account.accountLinking.trustedProviders`. On Better Auth versions that support `account.accountLinking.disableImplicitLinking`, including 1.7.29, set it to `true` in the host's account-linking configuration. The helper does not rewrite global account-linking options. Better Auth 1.7.25, the version pinned by this framework, does not support that setting, so the provider-scoped rejection remains required.

## Provider prerequisite

This integration is non-live until the Deesse provider separately allows the `email` scope and aligns its discovery claims, consent disclosure, registered client scopes, and client request. The provider must return the user's existing Deesse account email with its actual verified state. This helper does not access Google, Gmail, mailbox data, user data, credentials, or provider settings. It does not create synthetic email identities or merge accounts by matching email.
