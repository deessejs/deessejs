import { error, is } from "@deessejs/errors"
import { failureDescriptorSchema } from "@workspace/contracts/v1"
import { z } from "zod"
import { EXIT_ERROR } from "@/constants/exit.js"

export type CliErrorCode =
  | "not_found"
  | "network_error"
  | "parse_error"
  | "cli_outdated"
  | "cli_device_denied"
  | "cli_device_expired"

export type InternalCliErrorCode =
  | "target_exists"
  | "target_not_empty"
  | "invalid_target"
  | "invalid_arguments"
  | "template_invalid"
  | "block_invalid"
  | "auth_required"
  | "organization_not_found"
  | "organization_api_error"
  | "materialize_failed"
  | "install_failed"
  | "invalid_package_manager"
  | "internal"

export type AnyCliErrorCode = CliErrorCode | InternalCliErrorCode

const cliErrorFields = z.object({
  failure: failureDescriptorSchema,
  code: z.enum([
    "not_found",
    "network_error",
    "parse_error",
    "cli_outdated",
    "cli_device_denied",
    "cli_device_expired",
    "target_exists",
    "target_not_empty",
    "invalid_target",
    "invalid_arguments",
    "template_invalid",
    "block_invalid",
    "auth_required",
    "organization_not_found",
    "organization_api_error",
    "materialize_failed",
    "install_failed",
    "invalid_package_manager",
    "internal",
  ]),
  hint: z.string().optional(),
})

export const CliError = error({
  name: "CliError",
  fields: cliErrorFields,
  message: ({ failure }) => failure.safeMessage,
})
export type CliError = ReturnType<typeof CliError>

export const isCliError = (value: unknown): value is CliError =>
  is(value, CliError)

const publicCodes = new Set<string>([
  "not_found",
  "network_error",
  "parse_error",
  "cli_outdated",
  "cli_device_denied",
  "cli_device_expired",
])

const isPublicCliCode = (code: AnyCliErrorCode): code is CliErrorCode =>
  publicCodes.has(code)

export const makeCliError = (
  code: AnyCliErrorCode,
  message: string,
  hint?: string,
  cause?: Error,
): CliError => {
  const legacyCli = isPublicCliCode(code)
    ? {
        code,
        ...(hint ? { hint } : {}),
      }
    : undefined
  const failure = failureDescriptorSchema.parse({
    id: `cli.${code}`,
    category: code === "not_found" ? "not-found" : "bad-request",
    safeMessage: message,
    safeData: {},
    ...(legacyCli ? { legacyCli } : {}),
  })
  const instance = CliError({
    failure,
    code,
    ...(hint ? { hint } : {}),
  })
  return cause ? instance.from(cause) : instance
}

export const exitCode = (): number => EXIT_ERROR

export { networkError } from "@/errors/network.js"
export { parseError } from "@/errors/parse.js"
export { notFound } from "@/errors/not-found.js"
export { cliOutdated } from "@/errors/outdated.js"
export { cliDeviceDenied } from "@/errors/device-denied.js"
export { cliDeviceExpired } from "@/errors/device-expired.js"

export const targetExists = (dir: string): CliError =>
  makeCliError(
    "target_exists",
    `target directory "${dir}" already exists`,
    "choose an unused directory, or pass --force if the target already exists and is empty",
  )

export const targetNotEmpty = (dir: string): CliError =>
  makeCliError(
    "target_not_empty",
    `target directory "${dir}" is not empty`,
    "choose an empty directory; --force only allows an existing empty directory",
  )

export const invalidTarget = (dir: string, detail: string): CliError =>
  makeCliError(
    "invalid_target",
    `target path "${dir}" cannot be used safely`,
    detail,
  )

export const templateInvalid = (
  repository: string,
  detail: string,
  cause?: Error,
): CliError =>
  makeCliError(
    "template_invalid",
    `template source "${repository}" cannot be installed`,
    detail,
    cause,
  )

export const blockInvalid = (source: string, detail: string): CliError =>
  makeCliError("block_invalid", `block source "${source}" is invalid`, detail)

export const repositoryNotFound = (repository: string): CliError =>
  makeCliError(
    "not_found",
    `GitHub repository "${repository}" was not found`,
    "check the owner and repository name, and make sure the repository is public",
  )

export const materializeFailed = (dir: string, detail: string): CliError =>
  makeCliError("materialize_failed", `failed to create the project in "${dir}"`, detail)

export const installFailed = (
  pm: string,
  code: number | null,
  dir: string,
): CliError =>
  makeCliError(
    "install_failed",
    `${pm} install exited with code ${code ?? "unknown"}`,
    `Run "${pm} install" from "${dir}" to retry after fixing the installation issue.`,
  )

export const invalidPackageManager = (pm: string): CliError =>
  makeCliError(
    "invalid_package_manager",
    `unsupported package manager "${pm}"`,
    "choose one of: npm, pnpm, yarn, bun",
  )

export const internal = (detail: string): CliError =>
  makeCliError("internal", "unexpected internal error", detail)
