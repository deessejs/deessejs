import { organization, type OrganizationOptions } from "better-auth/plugins"
// Loads the repository env file into process.env before the flag is read.
import "@workspace/env/server"
import { requireEmailVerificationOnInvitationSchema } from "@workspace/env/schema"
import { sendInvitationEmail } from "@workspace/core/auth/organization/invitation"
import {
  beforeCreateOrganizationWithMarker,
  beforeUpdateOrganizationProtectingMarker,
} from "@workspace/core/auth/organization/provisioning"

/**
 * Resolve and validate the `requireEmailVerificationOnInvitation`
 * value when the options are built. The schema applies the default ("true")
 * when the env var is absent, so this is never undefined. The
 * guard refuses to start the process when the value is "false" AND
 * `NODE_ENV === "production"`, with no exception clause , the
 * contract is "production is true", full stop. There is no opt-in
 * variable: any value other than the literal strings "true" and
 * "false" is rejected.
 *
 * Exported as a function so tests can exercise each branch without
 * having to reload the module. The options call it when they are built.
 */
export function resolveRequireEmailVerification(
  raw: string,
  nodeEnv: string | undefined,
): boolean {
  if (raw !== "true" && raw !== "false") {
    // Defense in depth: the schema should have already caught this.
    throw new Error(
      `[auth] REQUIRE_EMAIL_VERIFICATION_ON_INVITATION must be "true" or "false" (got ${JSON.stringify(raw)}). Refusing to start.`,
    )
  }
  if (raw === "false" && nodeEnv === "production") {
    throw new Error(
      `[auth] REQUIRE_EMAIL_VERIFICATION_ON_INVITATION=false is not allowed in production. ` +
        `This is a test-only override. Refusing to start.`,
    )
  }
  return raw === "true"
}

/**
 * Build the organization plugin.
 *
 * Exported as a factory so the invitation-contract probe can hold
 * every option at its shipped value except the one under test. A
 * probe that rebuilt the option list by hand would drift from
 * production the first time an option was added here, and the whole
 * point of the probe is that it measures what ships.
 */
export function createOrganizationOptions(
  overrides: {
    requireEmailVerificationOnInvitation?: boolean
  } = {},
) {
  const requireEmailVerificationOnInvitation = resolveRequireEmailVerification(
    requireEmailVerificationOnInvitationSchema.parse(
      process.env.REQUIRE_EMAIL_VERIFICATION_ON_INVITATION || undefined,
    ),
    process.env.NODE_ENV,
  )
  return {
    allowUserToCreateOrganization: (user) => user.emailVerified === true,
    creatorRole: "owner",
    requireEmailVerificationOnInvitation,
    invitationExpiresIn: 60 * 60 * 48,
    membershipLimit: 100,
    invitationLimit: 100,
    disableOrganizationDeletion: false,
    organizationHooks: {
      beforeCreateOrganization: beforeCreateOrganizationWithMarker,
      beforeUpdateOrganization: beforeUpdateOrganizationProtectingMarker,
      beforeCreateInvitation: async ({ invitation }) => ({
        data: { ...invitation, role: "member" },
      }),
    },
    // The invitation delivery callback. `sendInvitationEmail` is the
    // Better Auth callback: it awaits the transport and is the
    // single point of structured logging.
    sendInvitationEmail,
    ...overrides,
  } satisfies OrganizationOptions
}

export function createOrganizationPlugin(
  overrides: Parameters<typeof createOrganizationOptions>[0] = {},
) {
  return organization(createOrganizationOptions(overrides))
}
