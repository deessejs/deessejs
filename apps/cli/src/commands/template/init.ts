import { relative, resolve } from "node:path"
import { Command } from "commander"
import ora from "ora"
import pc from "picocolors"
import {
  CliError,
  invalidPackageManager,
  installFailed,
  internal,
  templateInvalid,
} from "../../errors/index.js"
import { printError, printJson } from "../../output/index.js"
import {
  detectPackageManager,
  getInstallCommand,
  type PackageManagerInfo,
} from "../../utils/detect-pm.js"
import { spawn } from "../../utils/spawn.js"
import { materializeTemplatePlan } from "../../utils/materialize.js"
import { resolveProjectConfig } from "../../utils/project-config.js"
import {
  resolveTemplateSource,
  type TemplateSource,
  type ResolvedTemplateSource,
} from "../../utils/resolve-template.js"
import {
  resolveManagedTemplateInstallationPlan,
  resolveTemplateInstallationPlan,
} from "../../utils/template-plan.js"
import { readAuth } from "../../lib/auth/store/store.js"
import { ensurePaidPlatformTemplateAccess } from "../../utils/paid-template-access.js"

const VALID_PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const
type ValidPackageManager = (typeof VALID_PACKAGE_MANAGERS)[number]

function isValidPackageManager(value: string): value is ValidPackageManager {
  return VALID_PACKAGE_MANAGERS.some((pm) => pm === value)
}

function logVerbose(enabled: boolean, message: string): void {
  if (enabled) process.stderr.write(`[verbose] ${message}\n`)
}

function resolvePackageManager(
  requestedPm: string | undefined,
  dir: string
): PackageManagerInfo | null {
  if (requestedPm && isValidPackageManager(requestedPm)) {
    return { pm: requestedPm }
  }
  return detectPackageManager(dir)
}

function validatePackageManager(requestedPm: string | undefined): void {
  if (requestedPm !== undefined && !isValidPackageManager(requestedPm)) {
    throw invalidPackageManager(requestedPm)
  }
}

function printNextSteps(
  dir: string,
  packageManager: PackageManagerInfo | null,
  needsInstall: boolean
): void {
  const nextDir = relative(process.cwd(), dir) || "."
  console.log(`\n${pc.bold("Next steps")}`)
  console.log(pc.dim(`  cd ${nextDir}`))
  if (!packageManager) {
    console.log(pc.dim("  Install dependencies, then run the dev script.\n"))
    return
  }
  if (needsInstall)
    console.log(pc.dim(`  ${getInstallCommand(packageManager)}`))
  console.log(pc.dim(`  ${packageManager.pm} run dev\n`))
}

function printMissingPackageManagerNotice(): void {
  console.log(
    pc.yellow(
      "\nNo package manager detected (no packageManager field or lockfile)."
    )
  )
  console.log(
    pc.dim(
      "Skipping install. Install dependencies manually inside the project directory.\n"
    )
  )
}

async function installDependencies(
  packageManager: PackageManagerInfo,
  dir: string,
  verbose: boolean,
  json: boolean
): Promise<void> {
  const command = getInstallCommand(packageManager)
  const [bin = "npm", ...args] = command.split(" ")
  const spinner =
    verbose || json
      ? undefined
      : ora(
          `Installing dependencies with ${pc.cyan(packageManager.pm)}…`
        ).start()

  if (verbose && !json) {
    console.log(
      `\nInstalling dependencies with ${pc.cyan(packageManager.pm)} (verbose)…`
    )
    console.log(pc.dim(`  ${command}`))
  }

  const startedAt = Date.now()
  const code = await spawn(bin, args, {
    cwd: dir,
    stdio: verbose ? (json ? "pipe" : "inherit") : "ignore",
    reject: false,
  })
  if (code !== 0) {
    spinner?.fail("Dependency installation failed")
    if (!spinner && !json) {
      console.error(pc.red("✖ Dependency installation failed"))
    }
    throw installFailed(packageManager.pm, code, dir)
  }

  const duration = `${Math.round((Date.now() - startedAt) / 1000)}s`
  if (spinner) spinner.succeed(`Dependencies installed · ${duration}`)
  else if (!json)
    console.log(pc.green(`✔ Dependencies installed · ${duration}`))
}

async function resolveTemplatePlan(input: {
  template: TemplateSource
  useCatalog: boolean
  organizationSlug: string | undefined
  accessToken: string | undefined
  ref: string | undefined
}): Promise<Awaited<ReturnType<typeof resolveTemplateInstallationPlan>>> {
  if (
    input.useCatalog &&
    (input.organizationSlug ||
      input.template.requiresManaged ||
      input.template.sourceType === "managed")
  ) {
    await ensurePaidPlatformTemplateAccess({
      slug: input.template.slug,
      requiresManaged: input.template.requiresManaged,
      organizationSlug: input.organizationSlug,
      accessToken: input.accessToken,
    })
    const managed = await resolveManagedTemplateInstallationPlan({
      slug: input.template.slug,
      ...(input.template.owner && input.template.repo
        ? { repository: `${input.template.owner}/${input.template.repo}` }
        : {}),
      ...(input.organizationSlug
        ? { organizationSlug: input.organizationSlug }
        : {}),
      ...(input.accessToken ? { accessToken: input.accessToken } : {}),
    })
    if (managed.plan) return managed.plan
    if (managed.requiresManaged) {
      throw templateInvalid(
        input.template.slug,
        "this protected template must be initialized from its managed release"
      )
    }
  }
  if (!input.template.owner || !input.template.repo) {
    throw templateInvalid(
      input.template.slug,
      "this managed template has no published release yet"
    )
  }
  return resolveTemplateInstallationPlan(
    `${input.template.owner}/${input.template.repo}`,
    input.template.community ? input.template.sourceCommit : input.ref
  )
}

async function createTemplateProject(
  template: TemplateSource,
  useCatalog: boolean,
  organizationSlug: string | undefined,
  accessToken: string | undefined,
  dir: string,
  ref: string | undefined,
  force: boolean,
  showProgress: boolean,
  verbose: boolean
): Promise<string> {
  const repository =
    template.owner && template.repo
      ? `${template.owner}/${template.repo}`
      : template.slug
  if (template.community && ref) {
    throw templateInvalid(
      template.slug,
      "published community templates use their approved revision; remove --ref"
    )
  }
  const resolvedRef = template.community ? template.sourceCommit : ref
  if (template.owner && template.repo)
    logVerbose(verbose, `Source repository: https://github.com/${repository}`)
  else logVerbose(verbose, "Source: managed release archive")
  logVerbose(verbose, `Requested ref: ${resolvedRef ?? "default branch"}`)
  logVerbose(verbose, `Target directory: ${dir}`)
  const downloadSpinner = showProgress
    ? ora(`Downloading template from ${pc.cyan(repository)}…`).start()
    : undefined
  let plan
  try {
    plan = await resolveTemplatePlan({
      template,
      useCatalog,
      organizationSlug,
      accessToken,
      ref: resolvedRef,
    })
  } catch (error) {
    downloadSpinner?.fail("Template download failed")
    throw error
  }

  const projectConfig = resolveProjectConfig(plan).match({
    ok: (value) => value,
    err: (error) => {
      throw templateInvalid(template.slug, error.message, error)
    },
  })
  const projectPlan = projectConfig.plan
  logVerbose(
    verbose,
    projectConfig.generated
      ? 'Generated a default "deesse.json"'
      : 'Using the template\'s validated "deesse.json"'
  )

  downloadSpinner?.succeed("Template downloaded")
  logVerbose(verbose, `Resolved commit: ${plan.source.revision}`)
  logVerbose(
    verbose,
    `Files selected by deesse-template.json: ${plan.files.length}`
  )
  if (showProgress) {
    console.log(pc.dim(`  ${repository} · ${plan.source.revision.slice(0, 7)}`))
  }

  const createSpinner = showProgress
    ? ora("Creating project files…").start()
    : undefined
  try {
    await materializeTemplatePlan(projectPlan, dir, { force })
    const revision = plan.source.revision
    createSpinner?.succeed("Project files created")
    return revision
  } catch (error) {
    createSpinner?.fail("Project file creation failed")
    throw error
  }
}

export const initCommand = new Command("init")
  .description("Create a project from a template and install dependencies")
  .argument(
    "<slug-or-github-url>",
    "template slug or HTTPS URL to a GitHub repository"
  )
  .option(
    "--pm <name>",
    "override detected package manager (pnpm|npm|yarn|bun)"
  )
  .option("--dir <path>", "target directory (default: ./<template-name>)")
  .option(
    "--ref <branch>",
    "git ref to use (default: the repository's default branch)"
  )
  .option(
    "--organization <slug>",
    "initialize an organization-owned managed template"
  )
  .option("--no-install", "skip the install step")
  .option("--force", "allow an existing empty target directory")
  .option("--verbose", "show initialization details and package manager output")
  .option("--json", "JSON output for scripting")
  .action((slugOrUrl: string, options: InitCommandOptions) =>
    runInitCommand(slugOrUrl, options)
  )

type InitCommandOptions = {
  pm?: string
  dir?: string
  ref?: string
  organization?: string
  install: boolean
  force?: boolean
  verbose?: boolean
  json?: boolean
}

async function runInitCommand(
  slugOrUrl: string,
  options: InitCommandOptions
): Promise<void> {
  options = { ...options, json: !options.verbose || !!options.json }
  try {
    validatePackageManager(options.pm)
    const state = await loadTemplateState(slugOrUrl, options)
    await installAndReport(state, options)
  } catch (error) {
    reportInitError(error, options.json ?? false)
  }
}

async function loadTemplateState(
  slugOrUrl: string,
  options: InitCommandOptions
) {
  let template: TemplateSource
  let directRepository: ResolvedTemplateSource["directRepository"]
  let accessToken: string | undefined
  if (options.organization) {
    if (/^https?:\/\//i.test(slugOrUrl) || options.ref)
      throw templateInvalid(
        slugOrUrl,
        "organization templates use a managed release slug and do not accept --ref or GitHub URLs"
      )
    const auth = readAuth()
    if (!auth)
      throw templateInvalid(
        `@${options.organization}/${slugOrUrl}`,
        "sign in with deessejs auth login and confirm organization access"
      )
    accessToken = auth.access_token
    // The API's org-scoped release resolver is authoritative. Do not discover
    // private releases through the public template catalog or template.list.
    template = { slug: slugOrUrl, sourceType: "managed", requiresManaged: true }
    directRepository = null
  } else {
    const resolved = await resolveTemplateSource(slugOrUrl)
    template = resolved.template
    directRepository = resolved.directRepository
    accessToken = readAuth()?.access_token
  }
  const projectName =
    directRepository?.repo ?? template.templateSlug ?? template.slug
  const dir = resolve(process.cwd(), options.dir ?? `./${projectName}`)
  if (!options.json) {
    console.log()
    console.log(pc.bold(`Initializing ${projectName}`))
    console.log()
  }
  logVerbose(
    options.verbose ?? false,
    `Template source: ${directRepository ? "GitHub URL" : "catalog slug"}`
  )
  const revision = await createTemplateProject(
    template,
    !directRepository,
    options.organization,
    accessToken,
    dir,
    options.ref,
    options.force ?? false,
    !options.json,
    options.verbose ?? false
  )
  return { template, dir, revision }
}

async function installAndReport(
  state: Awaited<ReturnType<typeof loadTemplateState>>,
  options: InitCommandOptions
): Promise<void> {
  const { template, dir, revision } = state
  const packageManager = resolvePackageManager(options.pm, dir)

  if (!options.install) {
    logVerbose(
      options.verbose ?? false,
      "Dependency installation skipped (--no-install)"
    )
    if (options.json) {
      printJson({
        ok: true,
        slug: template.slug,
        dir,
        ref: revision,
        installed: false,
      })
    } else {
      printNextSteps(dir, packageManager, true)
    }
    return
  }

  if (!packageManager && !options.json) printMissingPackageManagerNotice()
  if (packageManager) {
    await installDependencies(
      packageManager,
      dir,
      options.verbose ?? false,
      !!options.json
    )
  }

  if (options.json) {
    printJson({
      ok: true,
      slug: template.slug,
      dir,
      ref: revision,
      installed: packageManager !== null,
      packageManager: packageManager?.pm ?? null,
    })
  } else {
    printNextSteps(dir, packageManager, false)
  }
}

function reportInitError(error: unknown, json: boolean): never {
  const cliError =
    error instanceof CliError
      ? error
      : internal(error instanceof Error ? error.message : String(error))
  if (json) {
    printJson({
      ok: false,
      code: cliError.code,
      message: cliError.message,
      hint: cliError.hint,
    })
  } else {
    printError(cliError)
  }
  process.exit(cliError.exitCode())
}
