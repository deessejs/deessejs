import { randomUUID } from "node:crypto"
import { z } from "zod"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { ProjectDisplayNameUpdateV1 } from "@workspace/contracts/v1"
import {
  VercelProjectEnvironmentScopeV1,
  VercelProjectEnvironmentVariableV1,
} from "@workspace/contracts/v1"
import { serverEnv } from "@workspace/env/server"
import type { CoreClient } from "@workspace/core/client"
import { GitHubRepositoryRequestError } from "@workspace/core/integrations/github-app"
import { GitHubProjectConfigRequestError } from "@workspace/core/integrations/github-app"
import { base } from "@/orpc/base.js"
import { authGuard } from "@/orpc/middleware/auth-middleware.js"
import { logger } from "@/constants/logger.js"

type ManagedVercelProvisioningResult = Awaited<
  ReturnType<
    CoreClient["managedVercelProjects"]["provisionManagedVercelProject"]
  >
>

function logHostingFailure(
  requestId: string,
  hosting: ManagedVercelProvisioningResult
) {
  if (hosting.state === "ready" || !hosting.diagnostic) return
  const providerStatus =
    "providerStatus" in hosting.diagnostic
      ? hosting.diagnostic.providerStatus
      : undefined
  logger.error("managed_vercel_provisioning_failed", undefined, {
    requestId,
    stage: hosting.diagnostic.stage,
    category: hosting.diagnostic.category,
    ...(providerStatus !== undefined ? { providerStatus } : {}),
  })
}

const deniedErrors = {
  ORGANIZATION_ACCESS_DENIED: {
    status: 403,
    message: "You cannot access this organization.",
  },
}

const environmentVariableInput = z.object({
  slug: z.string().min(1),
  projectId: z.string().uuid(),
  scope: VercelProjectEnvironmentScopeV1,
})

const environmentVariableErrors = {
  ...deniedErrors,
  PROJECT_NOT_FOUND: {
    status: 404,
    message: "This project was not found in this organization.",
  },
  PROJECT_MANAGEMENT_REQUIRED: {
    status: 403,
    message:
      "An organization owner or admin is required to manage environment variables.",
  },
  HOSTING_UNAVAILABLE: {
    status: 409,
    message: "Managed hosting is unavailable or not ready. Try again later.",
  },
  ENVIRONMENT_VARIABLE_NOT_FOUND: {
    status: 404,
    message:
      "This environment variable is no longer available in the selected environment.",
  },
  ENVIRONMENT_VARIABLE_SCOPE_CONFLICT: {
    status: 409,
    message:
      "This variable is shared with another environment or managed by a linked resource. Change it in Vercel.",
  },
  ENVIRONMENT_VARIABLE_INVALID: {
    status: 400,
    message: "Use a valid variable name and a value no larger than 64 KB.",
  },
  ENVIRONMENT_VARIABLE_PUBLIC_SECRET: {
    status: 400,
    message:
      "NEXT_PUBLIC_ variables are exposed to browsers. Choose Config or use a different key for a Secret.",
  },
}

function mapEnvironmentVariableError(
  error: unknown,
  errors: {
    ENVIRONMENT_VARIABLE_SCOPE_CONFLICT: (...args: never[]) => unknown
    ENVIRONMENT_VARIABLE_NOT_FOUND: (...args: never[]) => unknown
    ENVIRONMENT_VARIABLE_PUBLIC_SECRET: (...args: never[]) => unknown
    HOSTING_UNAVAILABLE: (...args: never[]) => unknown
  }
): never {
  if (error instanceof Error && "failure" in error) {
    const failure = error.failure
    if (failure === "scope_conflict")
      throw errors.ENVIRONMENT_VARIABLE_SCOPE_CONFLICT()
    if (failure === "not_found") throw errors.ENVIRONMENT_VARIABLE_NOT_FOUND()
    if (failure === "unsafe_public_secret")
      throw errors.ENVIRONMENT_VARIABLE_PUBLIC_SECRET()
  }
  throw errors.HOSTING_UNAVAILABLE()
}

function validEnvironmentValue(value: string): boolean {
  return new TextEncoder().encode(value).byteLength <= 64 * 1024
}

const listEnvironmentVariables = base
  .input(environmentVariableInput)
  .output(z.array(VercelProjectEnvironmentVariableV1))
  .errors(environmentVariableErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()
    const project = await context.core.githubApp.getGitHubProject({
      projectId: input.projectId,
      organizationId: organization.id,
    })
    if (!project) throw errors.PROJECT_NOT_FOUND()
    try {
      return await context.core.managedVercelProjects.listManagedVercelEnvironmentVariables(
        {
          organizationId: organization.id,
          projectId: project.id,
          scope: input.scope,
        }
      )
    } catch (error) {
      return mapEnvironmentVariableError(error, errors)
    }
  })

const createEnvironmentVariable = base
  .input(
    environmentVariableInput.extend({
      key: z
        .string()
        .regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
        .max(256),
      value: z.string().min(1).max(65_536),
      type: z.enum(["secret", "config"]).default("secret"),
    })
  )
  .errors(environmentVariableErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()
    if (!hasManagingRole(organization.role))
      throw errors.PROJECT_MANAGEMENT_REQUIRED()
    const project = await context.core.githubApp.getGitHubProject({
      projectId: input.projectId,
      organizationId: organization.id,
    })
    if (!project) throw errors.PROJECT_NOT_FOUND()
    if (!validEnvironmentValue(input.value))
      throw errors.ENVIRONMENT_VARIABLE_INVALID()
    if (
      input.type === "secret" &&
      input.key.toUpperCase().startsWith("NEXT_PUBLIC_")
    ) {
      throw errors.ENVIRONMENT_VARIABLE_PUBLIC_SECRET()
    }
    try {
      await context.core.managedVercelProjects.createManagedVercelEnvironmentVariable(
        {
          organizationId: organization.id,
          projectId: project.id,
          scope: input.scope,
          key: input.key,
          value: input.value,
          type: input.type,
        }
      )
      return { success: true as const }
    } catch (error) {
      return mapEnvironmentVariableError(error, errors)
    }
  })

const replaceEnvironmentVariable = base
  .input(
    environmentVariableInput.extend({
      id: z.string().min(1),
      value: z.string().min(1).max(65_536),
    })
  )
  .errors(environmentVariableErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()
    if (!hasManagingRole(organization.role))
      throw errors.PROJECT_MANAGEMENT_REQUIRED()
    const project = await context.core.githubApp.getGitHubProject({
      projectId: input.projectId,
      organizationId: organization.id,
    })
    if (!project) throw errors.PROJECT_NOT_FOUND()
    if (!validEnvironmentValue(input.value))
      throw errors.ENVIRONMENT_VARIABLE_INVALID()
    try {
      await context.core.managedVercelProjects.replaceManagedVercelEnvironmentVariable(
        {
          organizationId: organization.id,
          projectId: project.id,
          scope: input.scope,
          id: input.id,
          value: input.value,
        }
      )
      return { success: true as const }
    } catch (error) {
      return mapEnvironmentVariableError(error, errors)
    }
  })

const deleteEnvironmentVariable = base
  .input(environmentVariableInput.extend({ id: z.string().min(1) }))
  .errors(environmentVariableErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()
    if (!hasManagingRole(organization.role))
      throw errors.PROJECT_MANAGEMENT_REQUIRED()
    const project = await context.core.githubApp.getGitHubProject({
      projectId: input.projectId,
      organizationId: organization.id,
    })
    if (!project) throw errors.PROJECT_NOT_FOUND()
    try {
      await context.core.managedVercelProjects.deleteManagedVercelEnvironmentVariable(
        {
          organizationId: organization.id,
          projectId: project.id,
          scope: input.scope,
          id: input.id,
        }
      )
      return { success: true as const }
    } catch (error) {
      return mapEnvironmentVariableError(error, errors)
    }
  })

const repositoryErrors = {
  ...deniedErrors,
  GITHUB_INSTALLATION_NOT_CONNECTED: {
    status: 409,
    message: "Connect a GitHub App installation to this organization first.",
  },
  GITHUB_ACCOUNT_REQUIRED: {
    status: 409,
    message: "Connect or reconnect your GitHub account to list repositories.",
  },
  GITHUB_INSTALLATION_ACCESS_DENIED: {
    status: 403,
    message: "Your GitHub account cannot access this installation.",
  },
  GITHUB_REPOSITORIES_UNAVAILABLE: {
    status: 502,
    message: "GitHub repositories could not be loaded. Try again.",
  },
  GITHUB_REPOSITORY_NOT_ACCESSIBLE: {
    status: 404,
    message:
      "This repository is not available through your GitHub installation.",
  },
  GITHUB_REPOSITORY_CONTENTS_FORBIDDEN: {
    status: 403,
    message:
      "GitHub denied access to this repository. The app needs Contents read-only permission.",
  },
  GITHUB_PROJECT_CONFIG_UNAVAILABLE: {
    status: 502,
    message: "The repository configuration could not be inspected. Try again.",
  },
  GITHUB_PROJECT_CONFIG_CHANGED: {
    status: 409,
    message:
      "The default branch changed. Review the configuration again before importing.",
  },
  GITHUB_PROJECT_CONFIG_NOT_VALID: {
    status: 409,
    message:
      "The repository configuration is not valid and cannot be imported.",
  },
  GITHUB_PROJECT_NO_DEFAULT_BRANCH: {
    status: 409,
    message: "This repository does not have a default branch to import.",
  },
}

async function findOrganizationForMember(
  core: CoreClient,
  userId: string,
  slug: string
) {
  return core.githubApp.findGitHubAppWorkspaceForMember({ userId, slug })
}

function hasUsableGitHubConnection(
  connection:
    | {
        accessTokenExpiresAt: Date | null
        refreshTokenExpiresAt: Date | null
      }
    | undefined
): boolean {
  if (!connection || !connection.accessTokenExpiresAt)
    return Boolean(connection)
  const now = Date.now()
  if (connection.accessTokenExpiresAt.getTime() > now + 60_000) return true
  return Boolean(
    connection.refreshTokenExpiresAt &&
    connection.refreshTokenExpiresAt.getTime() > now
  )
}

function isHostingConfigured(): boolean {
  return Boolean(serverEnv.VERCEL_API_TOKEN && serverEnv.VERCEL_TEAM_ID)
}

type HostingStatus =
  | { state: "ready"; vercelProjectId: string }
  | { state: "needs_reconciliation" }
  | { state: "provisioning" }
  | null

function toHostingStatus(
  row: { state: string; vercelProjectId: string | null } | null
): HostingStatus {
  if (!row) return null
  if (row.vercelProjectId) {
    return { state: "ready", vercelProjectId: row.vercelProjectId }
  }
  if (row.state === "needs_reconciliation") {
    return { state: "needs_reconciliation" }
  }
  return { state: "provisioning" }
}

export const status = base
  .input(z.object({ slug: z.string() }))
  .errors(deniedErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()

    const [installation, linkedAccount] = await Promise.all([
      context.core.githubApp.getGitHubAppInstallation(organization.id),
      context.core.githubApp.getGitHubAccountTokenExpiry(context.user.id),
    ])

    return {
      installation: installation
        ? {
            accountLogin: installation.accountLogin,
            accountType: installation.accountType,
            connectedAt: installation.createdAt.toISOString(),
          }
        : null,
      githubAccountLinked: hasUsableGitHubConnection(linkedAccount),
      canManage: hasManagingRole(organization.role),
      appConfigured: Boolean(
        serverEnv.GITHUB_APP_CLIENT_ID &&
        serverEnv.GITHUB_APP_CLIENT_SECRET &&
        serverEnv.GITHUB_APP_SLUG &&
        serverEnv.GITHUB_APP_TOKEN_ENCRYPTION_KEY
      ),
      hostingConfigured: isHostingConfigured(),
    }
  })

const listRepositories = base
  .input(
    z.object({
      slug: z.string().min(1),
      page: z.number().int().min(1).max(10_000),
    })
  )
  .errors(repositoryErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const installation = await context.core.githubApp.getGitHubInstallationId(
      organization.id
    )
    if (!installation) throw errors.GITHUB_INSTALLATION_NOT_CONNECTED()

    let accessToken: string
    try {
      accessToken = await context.core.githubApp.getGitHubUserAccessToken(
        context.user.id
      )
    } catch {
      throw errors.GITHUB_ACCOUNT_REQUIRED()
    }

    try {
      return await context.core.githubApp.listGitHubInstallationRepositories({
        installationId: installation.installationId,
        accessToken,
        page: input.page,
      })
    } catch (error) {
      if (error instanceof GitHubRepositoryRequestError) {
        if (error.status === 401) throw errors.GITHUB_ACCOUNT_REQUIRED()
        if (error.status === 403 || error.status === 404) {
          throw errors.GITHUB_INSTALLATION_ACCESS_DENIED()
        }
      }
      throw errors.GITHUB_REPOSITORIES_UNAVAILABLE()
    }
  })

type GitHubInspectionErrorFactory = () => unknown

async function getRepositoryPageForInspection(
  core: CoreClient,
  input: {
    installationId: string
    accessToken: string
    page: number
  },
  errors: {
    accountRequired: GitHubInspectionErrorFactory
    installationAccessDenied: GitHubInspectionErrorFactory
    repositoriesUnavailable: GitHubInspectionErrorFactory
  }
) {
  try {
    return await core.githubApp.listGitHubInstallationRepositories(input)
  } catch (error) {
    if (error instanceof GitHubRepositoryRequestError && error.status === 401) {
      throw errors.accountRequired()
    }
    if (
      error instanceof GitHubRepositoryRequestError &&
      [403, 404].includes(error.status)
    ) {
      throw errors.installationAccessDenied()
    }
    throw errors.repositoriesUnavailable()
  }
}

async function inspectProjectConfigOrThrow(
  core: CoreClient,
  input: {
    fullName: string
    defaultBranch: string
    accessToken: string
  },
  errors: {
    accountRequired: GitHubInspectionErrorFactory
    contentsForbidden: GitHubInspectionErrorFactory
    configurationUnavailable: GitHubInspectionErrorFactory
  }
) {
  try {
    return await core.githubApp.inspectGitHubProjectConfig(input)
  } catch (error) {
    if (
      error instanceof GitHubProjectConfigRequestError &&
      error.status === 401
    ) {
      throw errors.accountRequired()
    }
    if (
      error instanceof GitHubProjectConfigRequestError &&
      error.status === 403
    ) {
      throw errors.contentsForbidden()
    }
    throw errors.configurationUnavailable()
  }
}

const inspectConfiguration = base
  .input(
    z.object({
      slug: z.string().min(1),
      repositoryId: z.number().int().positive(),
      page: z.number().int().min(1).max(10_000),
    })
  )
  .errors(repositoryErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const installation = await context.core.githubApp.getGitHubInstallationId(
      organization.id
    )
    if (!installation) throw errors.GITHUB_INSTALLATION_NOT_CONNECTED()

    let accessToken: string
    try {
      accessToken = await context.core.githubApp.getGitHubUserAccessToken(
        context.user.id
      )
    } catch {
      throw errors.GITHUB_ACCOUNT_REQUIRED()
    }

    const repositoryPage = await getRepositoryPageForInspection(
      context.core,
      {
        installationId: installation.installationId,
        accessToken,
        page: input.page,
      },
      {
        accountRequired: () => errors.GITHUB_ACCOUNT_REQUIRED(),
        installationAccessDenied: () =>
          errors.GITHUB_INSTALLATION_ACCESS_DENIED(),
        repositoriesUnavailable: () => errors.GITHUB_REPOSITORIES_UNAVAILABLE(),
      }
    )

    const repository = repositoryPage.repositories.find(
      (candidate) => candidate.id === input.repositoryId
    )
    if (!repository) throw errors.GITHUB_REPOSITORY_NOT_ACCESSIBLE()

    if (!repository.defaultBranch) {
      return {
        repository: {
          id: repository.id,
          fullName: repository.fullName,
          defaultBranch: null,
        },
        commitSha: null,
        configuration: { status: "no_default_branch" as const },
      }
    }

    const inspection = await inspectProjectConfigOrThrow(
      context.core,
      {
        fullName: repository.fullName,
        defaultBranch: repository.defaultBranch,
        accessToken,
      },
      {
        accountRequired: () => errors.GITHUB_ACCOUNT_REQUIRED(),
        contentsForbidden: () => errors.GITHUB_REPOSITORY_CONTENTS_FORBIDDEN(),
        configurationUnavailable: () =>
          errors.GITHUB_PROJECT_CONFIG_UNAVAILABLE(),
      }
    )
    return {
      repository: {
        id: repository.id,
        fullName: repository.fullName,
        defaultBranch: repository.defaultBranch,
      },
      ...inspection,
    }
  })

const listProjects = base
  .input(z.object({ slug: z.string().min(1) }))
  .errors(deniedErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()

    const projects = await context.core.githubApp.getGitHubProjects(
      organization.id
    )

    if (projects.length === 0) return { projects: [] }

    const checks = await context.core.githubApp.getGitHubProjectChecks(
      projects.map((project) => project.id)
    )

    const latestChecks = new Map<string, (typeof checks)[number]>()
    for (const check of checks) {
      if (!latestChecks.has(check.projectId)) {
        latestChecks.set(check.projectId, check)
      }
    }

    return {
      projects: projects.map((project) => {
        const check = latestChecks.get(project.id)
        return {
          id: project.id,
          name:
            project.displayName ??
            project.repositoryFullName.split("/").at(-1) ??
            project.repositoryFullName,
          repositoryId: project.repositoryId,
          repositoryFullName: project.repositoryFullName,
          repositoryUrl: project.repositoryUrl,
          isPrivate: project.isPrivate,
          defaultBranch: project.defaultBranch,
          configurationPath: project.configurationPath,
          status: check?.status ?? ("needs_revalidation" as const),
          lastCheckedAt: check?.checkedAt.toISOString() ?? null,
        }
      }),
    }
  })

const getProject = base
  .input(z.object({ slug: z.string().min(1), projectId: z.string().uuid() }))
  .errors({
    ...deniedErrors,
    PROJECT_NOT_FOUND: {
      status: 404,
      message: "This project was not found in this organization.",
    },
  })
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()

    const project = await context.core.githubApp.getGitHubProject({
      projectId: input.projectId,
      organizationId: organization.id,
    })

    if (!project) throw errors.PROJECT_NOT_FOUND()

    const check = await context.core.githubApp.getLatestGitHubProjectCheck(
      project.id
    )
    const managedVercelProject =
      await context.core.managedVercelProjects.readManagedVercelProject({
        organizationId: organization.id,
        projectId: project.id,
      })

    return {
      project: {
        ...project,
        name:
          project.displayName ??
          project.repositoryFullName.split("/").at(-1) ??
          project.repositoryFullName,
        status: check?.status ?? ("needs_revalidation" as const),
        lastCheckedAt: check?.checkedAt.toISOString() ?? null,
        commitSha: check?.commitSha ?? null,
        formatVersion: check?.formatVersion ?? null,
        pathCount: check?.pathCount ?? null,
        aliasCount: check?.aliasCount ?? null,
        hosting: toHostingStatus(managedVercelProject),
        hostingConfigured: isHostingConfigured(),
      },
    }
  })

const updateProjectDisplayName = base
  .input(
    z.object({
      slug: z.string().min(1),
      projectId: z.string().uuid(),
      ...ProjectDisplayNameUpdateV1.shape,
    })
  )
  .errors({
    ...deniedErrors,
    PROJECT_NOT_FOUND: {
      status: 404,
      message: "This project was not found in this organization.",
    },
    PROJECT_MANAGEMENT_REQUIRED: {
      status: 403,
      message: "An organization owner or admin is required to rename projects.",
    },
  })
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()
    if (!hasManagingRole(organization.role)) {
      throw errors.PROJECT_MANAGEMENT_REQUIRED()
    }

    const displayName = input.displayName?.trim() || null
    const updated = await context.core.githubApp.updateGitHubProjectDisplayName(
      {
        projectId: input.projectId,
        organizationId: organization.id,
        displayName,
      }
    )
    if (!updated) throw errors.PROJECT_NOT_FOUND()

    return { success: true as const, displayName }
  })

const importProject = base
  .input(
    z.object({
      slug: z.string().min(1),
      repositoryId: z.number().int().positive(),
      page: z.number().int().min(1).max(10_000),
      expectedCommitSha: z.string().regex(/^[a-f0-9]{40,64}$/i),
      hosting: z.boolean().default(false),
    })
  )
  .errors(repositoryErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    const installation = await context.core.githubApp.getGitHubInstallationId(
      organization.id
    )
    if (!installation) throw errors.GITHUB_INSTALLATION_NOT_CONNECTED()

    let accessToken: string
    try {
      accessToken = await context.core.githubApp.getGitHubUserAccessToken(
        context.user.id
      )
    } catch {
      throw errors.GITHUB_ACCOUNT_REQUIRED()
    }

    const repositoryPage = await getRepositoryPageForInspection(
      context.core,
      {
        installationId: installation.installationId,
        accessToken,
        page: input.page,
      },
      {
        accountRequired: () => errors.GITHUB_ACCOUNT_REQUIRED(),
        installationAccessDenied: () =>
          errors.GITHUB_INSTALLATION_ACCESS_DENIED(),
        repositoriesUnavailable: () => errors.GITHUB_REPOSITORIES_UNAVAILABLE(),
      }
    )
    const repository = repositoryPage.repositories.find(
      (candidate) => candidate.id === input.repositoryId
    )
    if (!repository) throw errors.GITHUB_REPOSITORY_NOT_ACCESSIBLE()
    const defaultBranch = repository.defaultBranch
    if (!defaultBranch) {
      throw errors.GITHUB_PROJECT_NO_DEFAULT_BRANCH()
    }

    const inspection = await inspectProjectConfigOrThrow(
      context.core,
      {
        fullName: repository.fullName,
        defaultBranch,
        accessToken,
      },
      {
        accountRequired: () => errors.GITHUB_ACCOUNT_REQUIRED(),
        contentsForbidden: () => errors.GITHUB_REPOSITORY_CONTENTS_FORBIDDEN(),
        configurationUnavailable: () =>
          errors.GITHUB_PROJECT_CONFIG_UNAVAILABLE(),
      }
    )

    if (inspection.commitSha !== input.expectedCommitSha) {
      throw errors.GITHUB_PROJECT_CONFIG_CHANGED()
    }
    const configuration = inspection.configuration
    if (configuration.status !== "valid") {
      throw errors.GITHUB_PROJECT_CONFIG_NOT_VALID()
    }

    const projectId = randomUUID()
    const checkedAt = new Date()
    const result = await context.core.githubApp.createGitHubProject({
      project: {
        id: projectId,
        organizationId: organization.id,
        repositoryId: String(repository.id),
        repositoryFullName: repository.fullName,
        repositoryUrl: repository.htmlUrl,
        isPrivate: repository.isPrivate,
        defaultBranch,
        configurationPath: "deesse.json",
        importedByUserId: context.user.id,
        importedAt: checkedAt,
      },
      check: {
        id: randomUUID(),
        projectId,
        status: "valid",
        commitSha: inspection.commitSha,
        formatVersion: configuration.formatVersion,
        pathCount: configuration.pathCount,
        aliasCount: configuration.aliasCount,
        checkedAt,
      },
    })

    if (!input.hosting) return result

    const hosting =
      await context.core.managedVercelProjects.provisionManagedVercelProject({
        organizationId: organization.id,
        projectId: result.projectId,
      })
    logHostingFailure(context.requestId, hosting)
    return {
      ...result,
      hostingState: hosting.state,
      ...(hosting.state === "ready"
        ? {
            vercelTeamId: hosting.vercelTeamId,
            vercelProjectId: hosting.vercelProjectId,
          }
        : {}),
    }
  })

const enableProjectHosting = base
  .input(z.object({ slug: z.string().min(1), projectId: z.string().uuid() }))
  .errors({
    ...deniedErrors,
    PROJECT_NOT_FOUND: {
      status: 404,
      message: "This project was not found in this organization.",
    },
    PROJECT_MANAGEMENT_REQUIRED: {
      status: 403,
      message: "An organization owner or admin is required to enable hosting.",
    },
    PROJECT_NOT_ELIGIBLE: {
      status: 409,
      message: "Hosting is available once the project configuration is valid.",
    },
    HOSTING_NOT_CONFIGURED: {
      status: 409,
      message:
        "Hosting is unavailable until the operator configures managed Vercel access.",
    },
    HOSTING_NEEDS_RECONCILIATION: {
      status: 409,
      message: "Hosting needs reconciliation. Contact support before retrying.",
    },
    HOSTING_UNAVAILABLE: {
      status: 502,
      message: "Hosting could not be enabled. Try again.",
    },
  })

  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization) throw errors.ORGANIZATION_ACCESS_DENIED()
    if (!hasManagingRole(organization.role)) {
      throw errors.PROJECT_MANAGEMENT_REQUIRED()
    }

    const project = await context.core.githubApp.getGitHubProject({
      projectId: input.projectId,
      organizationId: organization.id,
    })
    if (!project) throw errors.PROJECT_NOT_FOUND()

    const check = await context.core.githubApp.getLatestGitHubProjectCheck(
      project.id
    )
    if (check?.status !== "valid") throw errors.PROJECT_NOT_ELIGIBLE()
    if (!isHostingConfigured()) throw errors.HOSTING_NOT_CONFIGURED()

    // Shared managed provisioning: repeated calls reuse the durable intent.
    const hosting =
      await context.core.managedVercelProjects.provisionManagedVercelProject({
        organizationId: organization.id,
        projectId: project.id,
      })
    logHostingFailure(context.requestId, hosting)
    if (hosting.state === "ready") {
      return {
        hostingState: "ready" as const,
        vercelProjectId: hosting.vercelProjectId,
      }
    }
    if (hosting.state === "needs_reconciliation") {
      throw errors.HOSTING_NEEDS_RECONCILIATION()
    }
    throw errors.HOSTING_UNAVAILABLE()
  })

export const disconnect = base
  .input(z.object({ slug: z.string() }))
  .errors(deniedErrors)
  .use(authGuard)
  .handler(async ({ context, input, errors }) => {
    const organization = await findOrganizationForMember(
      context.core,
      context.user.id,
      input.slug
    )
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.ORGANIZATION_ACCESS_DENIED()
    }

    await context.core.githubApp.disconnectGitHubAppInstallation(
      organization.id
    )
    return { success: true as const }
  })

export const githubAppRouter = {
  status,
  disconnect,
  repositories: {
    list: listRepositories,
    inspectConfiguration,
    import: importProject,
  },
  projects: {
    list: listProjects,
    get: getProject,
    updateDisplayName: updateProjectDisplayName,
    enableHosting: enableProjectHosting,
    environmentVariables: {
      list: listEnvironmentVariables,
      create: createEnvironmentVariable,
      replace: replaceEnvironmentVariable,
      delete: deleteEnvironmentVariable,
    },
  },
}
