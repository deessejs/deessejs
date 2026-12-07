import { describe, expect, it, vi } from "vitest"
import type { BetterAuthOptions } from "better-auth"
import { genericOAuth } from "better-auth/plugins"
import {
  DEESSE_ISSUER,
  DEESSE_PROVIDER_ID,
  deesseProvider,
} from "../src/deesse-provider.js"

const validIdentity = {
  sub: "user-123",
  email: "person@example.test",
  email_verified: true,
}

function identityData(
  action: "create-user" | "link-account" | "sign-in" = "create-user",
  profile: Record<string, unknown> = validIdentity
) {
  return {
    user: {
      email: "person@example.test",
      emailVerified: true,
    },
    source: {
      action,
      method: "oauth",
      oauth: { providerId: DEESSE_PROVIDER_ID, profile },
    },
  }
}

describe("Deesse Better Auth provider", () => {
  it("pins discovery to the trusted issuer", () => {
    expect(DEESSE_ISSUER).toBe("https://app.deessejs.com/api/v1/auth")
  })

  it("accepts a verified callback identity and preserves the OIDC subject", async () => {
    const validator = vi.fn()
    const options = deesseProvider(
      { user: { validateUserInfo: validator } },
      { clientId: "synthetic-client" }
    )

    await expect(
      options.user?.validateUserInfo?.(
        identityData("sign-in") as Parameters<
          NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>
        >[0],
        {} as never
      )
    ).resolves.toBeUndefined()
    expect(options.plugins).toHaveLength(1)
    expect(options.user?.validateUserInfo).not.toBe(validator)
    expect(options.emailAndPassword).toBeUndefined()
  })

  it.each([
    ["missing subject", { email: "person@example.test", email_verified: true }],
    ["missing email", { sub: "user-123", email_verified: true }],
    ["unverified email", { ...validIdentity, email_verified: false }],
  ])("rejects %s claims", async (_label, profile) => {
    const options = deesseProvider({}, { clientId: "synthetic-client" })
    const result = await options.user?.validateUserInfo?.(
      identityData("create-user", profile) as Parameters<
        NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>
      >[0],
      {} as never
    )

    expect(result).toMatchObject({ error: "invalid_deesse_identity" })
  })

  it("rejects an existing-email collision instead of implicitly linking", async () => {
    const options = deesseProvider({}, { clientId: "synthetic-client" })
    const result = await options.user?.validateUserInfo?.(
      identityData("link-account") as Parameters<
        NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>
      >[0],
      {} as never
    )

    expect(result).toMatchObject({ error: "deesse_account_linking_disabled" })
  })

  it("preserves existing auth behavior and validators when explicitly opted in", async () => {
    const validateUserInfo = vi.fn().mockResolvedValue(undefined)
    const existingPlugin = genericOAuth({ config: [] })
    const existingOptions: BetterAuthOptions = {
      emailAndPassword: { enabled: true },
      plugins: [existingPlugin],
      account: {
        accountLinking: {
          enabled: true,
          trustedProviders: ["github"],
        },
      },
      user: { validateUserInfo },
    }
    const options = deesseProvider(existingOptions, {
      clientId: "synthetic-client",
    })

    expect(existingOptions.plugins).toEqual([existingPlugin])
    expect(options.plugins).toHaveLength(2)
    expect(options.plugins?.[0]).toBe(existingPlugin)
    expect(options.emailAndPassword).toEqual({ enabled: true })
    expect(options.account?.accountLinking).toEqual({
      enabled: true,
      trustedProviders: ["github"],
    })
    expect(options.account?.accountLinking?.trustedProviders).not.toContain(
      DEESSE_PROVIDER_ID
    )

    await options.user?.validateUserInfo?.(
      {
        user: { email: "person@example.test", emailVerified: true },
        source: { action: "create-user", method: "email-password" },
      },
      {} as never
    )
    expect(validateUserInfo).toHaveBeenCalledOnce()
  })
})
