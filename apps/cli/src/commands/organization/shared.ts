import type { Organization } from "@/api/organizations.js"
import { internal, isCliError, makeCliError, type CliError } from "@/errors/index.js"
import { formatError } from "@/output/index.js"
import { errorFields, json, diagnostic } from "@/output/lifecycle.js"
import { readAuth } from "@/lib/auth/store/store.js"

type ActiveOrganizationState =
  | { status: "active"; organization: Organization }
  | { status: "unset" }
  | { status: "stale" }

export const activeOrganizationState = (
  activeOrganizationId: string | null,
  organizations: Organization[]
): ActiveOrganizationState => {
  if (!activeOrganizationId) return { status: "unset" }
  const organization = organizations.find(
    (item) => item.id === activeOrganizationId
  )
  return organization ? { status: "active", organization } : { status: "stale" }
}

export const cannotSelectOrganization = (): CliError =>
  makeCliError(
    "organization_api_error",
    "The organization could not be selected.",
    "Retry the command, then run `deessejs organization current` to check the server session."
  )

export const authRequired = (): CliError =>
  makeCliError(
    "auth_required",
    "This command requires an active CLI session.",
    "Run `deessejs auth login` to sign in."
  )

export const inaccessibleOrganization = (): CliError =>
  makeCliError(
    "organization_not_found",
    "Organization not found or you are not a member.",
    "Run `deessejs organization list` to see your organizations."
  )

export const isRecordWithCode = (error: unknown): error is { code: unknown } =>
  typeof error === "object" && error !== null && "code" in error

export const organizationErrorFromCode = (
  code: unknown
): CliError | undefined => {
  if (code === "UNAUTHORIZED") return authRequired()
  if (
    code === "ORGANIZATION_ACCESS_DENIED" ||
    code === "USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION" ||
    code === "ORGANIZATION_NOT_FOUND"
  ) {
    return inaccessibleOrganization()
  }
  if (code === "TEMPLATE_SLUG_CONFLICT")
    return makeCliError(
      "organization_api_error",
      "This organization already has a template with that slug.",
      "Choose a different --slug value."
    )
  if (code === "TEMPLATE_GITHUB_SOURCE_INVALID")
    return makeCliError(
      "organization_api_error",
      "Use a URL to a public GitHub repository.",
      "Check --repository and try again."
    )
  if (code === "TEMPLATE_GITHUB_FETCH_FAILED")
    return makeCliError(
      "network_error",
      "GitHub data could not be fetched.",
      "Check the repository URL and retry."
    )
  if (code === "ORGANIZATION_EMAIL_VERIFICATION_REQUIRED") {
    return makeCliError(
      "organization_api_error",
      "Verify your email before creating an organization.",
      "Open the verification email for your account, then retry."
    )
  }
  if (
    code === "ORGANIZATION_NAME_INVALID" ||
    code === "ORGANIZATION_SLUG_INVALID"
  ) {
    return makeCliError(
      "organization_api_error",
      "That organization name cannot be used.",
      "Choose a different name and try again."
    )
  }
  if (code === "ORGANIZATION_CREATE_IN_PROGRESS") {
    return makeCliError(
      "organization_api_error",
      "An organization is already being created for this account.",
      "Wait a moment, then retry."
    )
  }
  if (code === "ORGANIZATION_CREATE_FAILED") {
    return makeCliError(
      "organization_api_error",
      "The organization could not be created.",
      "Retry in a moment."
    )
  }
}

const organizationError = (error: unknown): CliError => {
  if (isCliError(error)) return error
  if (isRecordWithCode(error)) {
    const mapped = organizationErrorFromCode(error.code)
    if (mapped) return mapped
  }
  if (error instanceof TypeError) {
    return makeCliError(
      "network_error",
      "Could not reach the DeesseJS API.",
      error.message
    )
  }
  return internal("The organization request failed unexpectedly.")
}

export const organizationRejection = {
  json: (error: unknown) => json(errorFields(organizationError(error))),
  text: (error: unknown) => diagnostic(formatError(organizationError(error))),
}

export const signedInToken = () => {
  const stored = readAuth()
  if (!stored) throw authRequired()
  return stored.access_token
}

export const collectLabel = (
  value: string,
  previous: string[] = []
): string[] => [...previous, value]
