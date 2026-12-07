import type { BetterAuthOptions } from "better-auth"
import { genericOAuth } from "better-auth/plugins"

/** The issuer is fixed to the canonical production auth origin. */
export const DEESSE_ISSUER = "https://app.deessejs.com/api/v1/auth"
export const DEESSE_PROVIDER_ID = "deesse"

const DISCOVERY_URL = `${DEESSE_ISSUER}/.well-known/openid-configuration`

type ValidateUserInfo = NonNullable<
  NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]
>
type ValidateUserInfoData = Parameters<ValidateUserInfo>[0]

function validateDeesseIdentity({ user, source }: ValidateUserInfoData) {
  if (source.oauth?.providerId !== DEESSE_PROVIDER_ID) return

  const profile = source.oauth.profile
  if (
    typeof profile?.sub !== "string" ||
    profile.sub.trim().length === 0
  ) {
    return {
      error: "invalid_deesse_identity",
      errorDescription: "Deesse did not provide a verified email identity.",
    }
  }

  if (
    typeof profile.email !== "string" ||
    profile.email.trim().length === 0
  ) {
    return {
      error: "invalid_deesse_identity",
      errorDescription: "Deesse did not provide a verified email identity.",
    }
  }

  if (profile.email_verified !== true || user.emailVerified !== true) {
    return {
      error: "invalid_deesse_identity",
      errorDescription: "Deesse did not provide a verified email identity.",
    }
  }

  if (user.email?.toLowerCase() !== profile.email.toLowerCase()) {
    return {
      error: "invalid_deesse_identity",
      errorDescription: "Deesse did not provide a verified email identity.",
    }
  }

  if (source.action === "link-account") {
    return {
      error: "deesse_account_linking_disabled",
      errorDescription: "Deesse accounts cannot be linked to an existing account.",
    }
  }
}

/**
 * Adds the first-party Deesse OIDC provider and its identity safety checks to
 * an existing Better Auth configuration. Call this only when opting in.
 * Existing validators and plugin entries are preserved.
 */
export function deesseProvider(
  options: BetterAuthOptions,
  credentials: { clientId: string; clientSecret?: string }
): BetterAuthOptions {
  if (!credentials.clientId.trim()) {
    throw new Error("Deesse OAuth client ID must not be empty.")
  }
  if (
    credentials.clientSecret !== undefined &&
    !credentials.clientSecret.trim()
  ) {
    throw new Error("Deesse OAuth client secret must not be empty.")
  }

  const existingValidator = options.user?.validateUserInfo

  return {
    ...options,
    user: {
      ...options.user,
      validateUserInfo: async (data, context) => {
        const existingResult = await existingValidator?.(data, context)
        if (existingResult) return existingResult
        return validateDeesseIdentity(data)
      },
    },
    plugins: [
      ...(options.plugins ?? []),
      genericOAuth({
        config: [
          {
            providerId: DEESSE_PROVIDER_ID,
            name: "Deesse",
            clientId: credentials.clientId,
            ...(credentials.clientSecret
              ? { clientSecret: credentials.clientSecret }
              : {}),
            discoveryUrl: DISCOVERY_URL,
            requireIdTokenVerification: true,
            scopes: ["openid", "email"],
            accountSubject: ({ profile }) =>
              typeof profile.sub === "string" ? profile.sub : "",
            mapProfileToUser: (profile) => ({
              emailVerified: profile.emailVerified === true,
            }),
          },
        ],
      }),
    ],
  }
}
