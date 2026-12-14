import type { BetterAuthOptions } from "better-auth"
import { genericOAuth } from "better-auth/plugins"
import type { GenericOAuthUserInfo } from "better-auth/plugins/generic-oauth"
import type { OAuthAccountKeyContext } from "better-auth/oauth2"
import { decodeJwt } from "jose"

/** Fixed issuer checked against the already-verified ID token. */
export const DEESSE_ISSUER = "https://app.deessejs.com/api/v1/auth"
/** Better Auth keys this provider ID to the fixed issuer above. */
export const DEESSE_PROVIDER_ID = "deesse"
export const DEESSE_OIDC_SCOPES = ["openid", "email"] as const

const DISCOVERY_URL = `${DEESSE_ISSUER}/.well-known/openid-configuration`

/**
 * Generic OAuth calls this after its ID-token verification. Decode only to
 * compare the already-verified issuer and subject with the fixed contract.
 */
export function resolveDeesseAccountSubject({
  tokens,
  profile,
}: OAuthAccountKeyContext<GenericOAuthUserInfo>): string {
  if (typeof tokens.idToken !== "string") return ""

  try {
    const claims = decodeJwt(tokens.idToken)
    if (
      claims.iss !== DEESSE_ISSUER ||
      typeof claims.sub !== "string" ||
      claims.sub !== profile.sub
    ) {
      return ""
    }
    return claims.sub
  } catch {
    return ""
  }
}

/** Maps only the Deesse email identity fields into Better Auth's user model. */
export function mapDeesseProfile(profile: GenericOAuthUserInfo) {
  return {
    email: typeof profile.email === "string" ? profile.email : "",
    emailVerified: profile.emailVerified === true,
  }
}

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
            scopes: [...DEESSE_OIDC_SCOPES],
            accountSubject: resolveDeesseAccountSubject,
            mapProfileToUser: mapDeesseProfile,
          },
        ],
      }),
    ],
  }
}
