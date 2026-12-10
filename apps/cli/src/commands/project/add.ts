import { command } from "@/lib/command.js"
import { CliError } from "@/errors/index.js"
import { signedInToken } from "@/commands/organization/shared.js"
import { createAuthenticatedORPCClient } from "@/api/client.js"
import {
  commandOutput,
  json,
  text,
  success,
  cancelled,
  type Outcome,
  type Invocation,
} from "@/output/lifecycle.js"

type ProjectAddResult = {
  ok: true
  projectId: string
  organization: string
  repository: string
  defaultBranch: string
  configurationPath: "deesse.json"
  commitSha: string
  alreadyImported: boolean
}

type ProjectAddOptions = {
  organization: string
  repository: string
  yes?: boolean
  json?: boolean
  output?: string
  verbose?: boolean
}

type AuthenticatedClient = ReturnType<typeof createAuthenticatedORPCClient>
type RepositoryOperations = AuthenticatedClient["githubApp"]["repositories"]
type Inspection = Awaited<
  ReturnType<RepositoryOperations["inspectConfiguration"]>
>

const projectError = (error: unknown): CliError => {
  if (error instanceof CliError) return error
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined
  if (code === "UNAUTHORIZED")
    return new CliError(
      "auth_required",
      "Your CLI session has expired.",
      "Run `deessejs auth login` to sign in again."
    )
  if (code === "ORGANIZATION_ACCESS_DENIED")
    return new CliError(
      "organization_not_found",
      "Organization not found or you are not an owner or admin.",
      "Choose an organization where you have a managing role."
    )
  if (code === "GITHUB_INSTALLATION_NOT_CONNECTED")
    return new CliError(
      "organization_api_error",
      "This organization has no connected GitHub App installation.",
      "Connect a GitHub App installation in organization settings, then retry."
    )
  if (code === "GITHUB_ACCOUNT_REQUIRED")
    return new CliError(
      "organization_api_error",
      "Connect or reconnect your GitHub account before importing a project.",
      "Reconnect GitHub in your account settings, then retry."
    )
  if (code === "GITHUB_INSTALLATION_ACCESS_DENIED")
    return new CliError(
      "organization_api_error",
      "Your GitHub account cannot access this organization's installation.",
      "Ask an organization owner to check the GitHub App installation."
    )
  if (code === "GITHUB_REPOSITORY_NOT_ACCESSIBLE")
    return new CliError(
      "organization_api_error",
      "That repository is not available through this organization's GitHub App installation.",
      "Check the owner/name and installation repository access."
    )
  if (code === "GITHUB_PROJECT_CONFIG_NOT_VALID")
    return new CliError(
      "organization_api_error",
      "The repository's deesse.json configuration is not valid.",
      "Fix deesse.json on the repository's default branch, then retry."
    )
  if (code === "GITHUB_PROJECT_CONFIG_CHANGED")
    return new CliError(
      "organization_api_error",
      "The repository changed after inspection, so it was not imported.",
      "Review the updated configuration and run the command again."
    )
  if (code === "GITHUB_PROJECT_NO_DEFAULT_BRANCH")
    return new CliError(
      "organization_api_error",
      "The repository does not have a default branch.",
      "Set a default branch on GitHub, then retry."
    )
  if (
    code === "GITHUB_REPOSITORIES_UNAVAILABLE" ||
    code === "GITHUB_PROJECT_CONFIG_UNAVAILABLE"
  )
    return new CliError(
      "network_error",
      "GitHub repository data could not be loaded.",
      "Check your GitHub connection and retry."
    )
  if (error instanceof TypeError)
    return new CliError(
      "network_error",
      "Could not reach the DeesseJS API.",
      error.message
    )
  return new CliError(
    "organization_api_error",
    "The project could not be imported.",
    "Retry the command. If the problem continues, contact support."
  )
}

function normalizeRepository(value: string): string {
  if (!/^[^/\s]+\/[^/\s]+$/.test(value)) {
    throw new CliError(
      "invalid_arguments",
      `Invalid repository "${value}". Expected owner/name.`,
      "For example: --repository acme/storefront."
    )
  }
  return value
}

function confirmImport(): Promise<boolean> {
  if (!process.stdin.isTTY) {
    throw new CliError(
      "invalid_arguments",
      "Import confirmation requires a TTY.",
      "Pass --yes to confirm in scripts or JSON mode."
    )
  }
  process.stderr.write("Import this repository into the organization? [y/N] ")
  return new Promise((resolve) => {
    process.stdin.once("data", (value: Buffer) => {
      process.stdin.pause()
      resolve(["y", "yes"].includes(String(value).trim().toLowerCase()))
    })
  })
}

async function findRepository(
  client: AuthenticatedClient,
  organization: string,
  fullName: string
) {
  for (let page = 1; page <= 10_000; page += 1) {
    const result = await client.githubApp.repositories.list({
      slug: organization,
      page,
    })
    const repository = result.repositories.find(
      (candidate) => candidate.fullName === fullName
    )
    if (repository) return { repository, page }
    if (page * result.perPage >= result.totalCount) break
  }
  throw new CliError(
    "organization_api_error",
    `Repository "${fullName}" was not found in the organization's GitHub App installation.`,
    "Check the exact owner/name and make sure the installation has access."
  )
}

const output = commandOutput<
  Outcome<ProjectAddResult, never, { ok: true; cancelled: true }>
>({
  start: "Inspecting repository configuration...",
  success: {
    json,
    text: (result) =>
      text(
        result.alreadyImported
          ? `${result.repository} is already imported into ${result.organization} (project ${result.projectId}).`
          : `Imported ${result.repository} into ${result.organization} (project ${result.projectId}).`
      ),
  },
  cancelled: {
    json,
    text: () => text("Cancelled. No project was imported."),
  },
})

export const projectAddCommand = command({
  name: "add",
  output,
  handler: async (
    _invocation: Invocation,
    options: ProjectAddOptions
  ) => {
    const fullName = normalizeRepository(options.repository)
    const client = createAuthenticatedORPCClient(signedInToken())
    try {
      const { repository, page } = await findRepository(
        client,
        options.organization,
        fullName
      )
      const inspection: Inspection =
        await client.githubApp.repositories.inspectConfiguration({
          slug: options.organization,
          repositoryId: repository.id,
          page,
        })
      if (!repository.defaultBranch) {
        throw new CliError(
          "organization_api_error",
          "The repository does not have a default branch.",
          "Set a default branch on GitHub, then retry."
        )
      }
      if (!inspection.commitSha || inspection.configuration.status !== "valid") {
        throw new CliError(
          "organization_api_error",
          inspection.configuration.status === "no_default_branch"
            ? "The repository does not have a default branch."
            : "The repository's deesse.json configuration is not valid.",
          "Set a default branch and fix deesse.json on it, then retry."
        )
      }

      process.stderr.write(
        [
          "Project import preview",
          `  Organization: ${options.organization}`,
          `  Repository: ${repository.fullName}`,
          `  Default branch: ${repository.defaultBranch}`,
          "  Configuration: deesse.json (valid)",
          `  Commit: ${inspection.commitSha}`,
          "",
        ].join("\n")
      )

      const jsonMode =
        options.json ||
        options.output === "json" ||
        (options.output === undefined && !options.verbose)
      if (!options.yes && (jsonMode || !process.stdin.isTTY)) {
        throw new CliError(
          "invalid_arguments",
          "Project import requires explicit confirmation in JSON or non-interactive mode.",
          "Review the preview and rerun with --yes."
        )
      }
      if (!options.yes && !(await confirmImport()))
        return cancelled({ ok: true, cancelled: true })

      const imported = await client.githubApp.repositories.import({
        slug: options.organization,
        repositoryId: repository.id,
        page,
        expectedCommitSha: inspection.commitSha,
      })
      return success({
        ok: true,
        projectId: imported.projectId,
        organization: options.organization,
        repository: repository.fullName,
        defaultBranch: repository.defaultBranch,
        configurationPath: "deesse.json",
        commitSha: inspection.commitSha,
        alreadyImported: imported.alreadyImported,
      })
    } catch (error) {
      throw projectError(error)
    }
  },
})
  .description(
    "Import an existing GitHub repository as an organization project"
  )
  .requiredOption("--organization <slug>", "organization slug")
  .requiredOption("--repository <owner/name>", "GitHub repository")
  .option("--yes", "confirm and import without an interactive prompt")
