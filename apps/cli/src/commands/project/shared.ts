import { CliError } from "@/errors/index.js"
import { formatError } from "@/output/index.js"
import { createAuthenticatedORPCClient } from "@/api/client.js"
import { signedInToken } from "@/commands/organization/shared.js"
import { diagnostic, errorFields, json } from "@/output/lifecycle.js"

export const projectClient = () =>
  createAuthenticatedORPCClient(signedInToken())

const isRecordWithCode = (error: unknown): error is { code: unknown } =>
  typeof error === "object" && error !== null && "code" in error

export const projectError = (error: unknown): CliError => {
  if (error instanceof CliError) return error
  if (isRecordWithCode(error)) {
    if (error.code === "PROJECT_NOT_FOUND") {
      return new CliError(
        "not_found",
        "Project not found in this organization.",
        "Check the project ID and organization slug."
      )
    }
    if (
      error.code === "ORGANIZATION_ACCESS_DENIED" ||
      error.code === "UNAUTHORIZED"
    ) {
      return new CliError(
        "organization_not_found",
        "Organization not found or you are not a member.",
        "Run `deessejs organization list` to see your organizations."
      )
    }
  }
  if (error instanceof TypeError) {
    return new CliError(
      "network_error",
      "Could not reach the DeesseJS API.",
      error.message
    )
  }
  return new CliError(
    "organization_api_error",
    "The organization project request failed.",
    error instanceof Error ? error.message : "Retry the command."
  )
}

export const projectRejection = {
  json: (error: unknown) => json(errorFields(projectError(error))),
  text: (error: unknown) => diagnostic(formatError(projectError(error))),
}

export type ProjectStatus =
  | "valid"
  | "needs_revalidation"
  | "configuration_invalid"
  | "access_unavailable"
  | "check_failed"

export const projectStatusLabel = (status: ProjectStatus): string => {
  switch (status) {
    case "valid":
      return "valid"
    case "needs_revalidation":
      return "stale, needs revalidation"
    case "configuration_invalid":
      return "configuration invalid"
    case "access_unavailable":
      return "GitHub access unavailable"
    case "check_failed":
      return "last check failed"
  }
}

export const formatProjectList = (
  projects: Array<{
    name: string
    repositoryFullName: string
    repositoryUrl: string
    isPrivate: boolean
    defaultBranch: string
    configurationPath: string
    status: ProjectStatus
    lastCheckedAt: string | null
  }>
): string => {
  if (projects.length === 0) return "No projects found in this organization.\n"
  const rows = projects.map((project) => [
    project.name,
    project.repositoryFullName,
    project.repositoryUrl,
    project.isPrivate ? "private" : "public",
    project.defaultBranch,
    project.configurationPath,
    projectStatusLabel(project.status),
    project.lastCheckedAt ?? "never",
  ])
  const headers = [
    "name",
    "repository",
    "URL",
    "visibility",
    "branch",
    "config",
    "validation",
    "last checked",
  ]
  const widths = headers.map((header, index) =>
    Math.max(header.length, ...rows.map((row) => row[index]?.length ?? 0))
  )
  return [headers, ...rows]
    .map((row) =>
      row
        .map((value, index) => value.padEnd(widths[index] ?? 0))
        .join("  ")
        .trimEnd()
    )
    .join("\n") + "\n"
}

export const formatProjectInfo = (project: {
  id: string
  name: string
  repositoryFullName: string
  repositoryUrl: string
  isPrivate: boolean
  defaultBranch: string
  configurationPath: string
  status: ProjectStatus
  lastCheckedAt: string | null
}): string => {
  const fields: Array<[string, string]> = [
    ["id", project.id],
    ["name", project.name],
    ["repository", project.repositoryFullName],
    ["URL", project.repositoryUrl],
    ["visibility", project.isPrivate ? "private" : "public"],
    ["default branch", project.defaultBranch],
    ["configuration", project.configurationPath],
    ["validation", projectStatusLabel(project.status)],
    ["last checked", project.lastCheckedAt ?? "never"],
  ]
  const labelWidth = Math.max(...fields.map(([label]) => label.length))
  return `Project\n${fields.map(([label, value]) => `${label.padEnd(labelWidth)}  ${value}`).join("\n")}\n`
}
