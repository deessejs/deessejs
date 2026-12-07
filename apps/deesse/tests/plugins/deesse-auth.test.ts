import { describe, expect, it, vi } from "vitest"
import { SignJWT } from "jose"
import type { BetterAuthOptions } from "better-auth"
import { jwt } from "better-auth/plugins"
import {
  DEESSE_ISSUER,
  DEESSE_OIDC_SCOPES,
  DEESSE_PROVIDER_ID,
  deesseProvider,
  mapDeesseProfile,
  resolveDeesseAccountSubject,
} from "../../src/plugins/deesse-auth/index.js"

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
    expect(DEESSE_OIDC_SCOPES).toEqual(["openid", "email"])
  })

  it("maps only the existing email and its verified state", () => {
    expect(
      mapDeesseProfile({
        id: "user-123",
        sub: "user-123",
        email: "person@example.test",
        emailVerified: true,
        email_verified: true,
        name: "Not requested",
        image: "https://example.test/avatar.png",
      })
    ).toEqual({ email: "person@example.test", emailVerified: true })
  })

  it("returns the subject only for a matching issuer and profile", async () => {
    // This synthetic token exercises claim interpretation only. Generic OAuth
    // verifies signature, audience, issuer metadata, and nonce before the
    // accountSubject callback runs.
    const key = new Uint8Array(32).fill(7)
    const makeToken = (iss: string, sub: string) =>
      new SignJWT({ iss, sub })
        .setProtectedHeader({ alg: "HS256" })
        .sign(key)
    const profile = {
      id: "user-123",
      sub: "user-123",
      email: "person@example.test",
      name: "",
    }

    const validToken = await makeToken(DEESSE_ISSUER, "user-123")
    expect(
      resolveDeesseAccountSubject({
        tokens: { idToken: validToken },
        profile: { ...profile, emailVerified: true },
      })
    ).toBe("user-123")

    const otherIssuerToken = await makeToken(
      "https://issuer.example.test",
      "user-123"
    )
    expect(
      resolveDeesseAccountSubject({
        tokens: { idToken: otherIssuerToken },
        profile: { ...profile, emailVerified: true },
      })
    ).toBe("")

    const otherSubjectToken = await makeToken(DEESSE_ISSUER, "other-user")
    expect(
      resolveDeesseAccountSubject({
        tokens: { idToken: otherSubjectToken },
        profile: { ...profile, emailVerified: true },
      })
    ).toBe("")

    expect(
      resolveDeesseAccountSubject({
        tokens: {},
        profile: { ...profile, emailVerified: true },
      })
    ).toBe("")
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
    const existingPlugin = jwt({})
    const existingOptions: BetterAuthOptions = {
      emailAndPassword: { enabled: true },
      plugins: [existingPlugin],
      account: {
        accountLinking: {
          enabled: true,
          disableImplicitLinking: true,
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
      disableImplicitLinking: true,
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
