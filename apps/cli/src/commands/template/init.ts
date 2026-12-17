import { command } from "@/lib/command.js"
import {
  commandOutput,
  json,
  text,
  success,
  type Invocation,
  type Outcome,
} from "@/output/lifecycle.js"
import { relative, resolve } from "node:path"
import pc from "picocolors"
import {
  installFailed,
  invalidPackageManager,
  invalidTarget,
  templateInvalid,
} from "@/errors/index.js"
import {
  detectPackageManager,
  getInstallCommand,
  type PackageManager,
  type PackageManagerInfo,
} from "@/utils/detect-pm.js"
import { spawn } from "@/utils/spawn.js"
import { materializeTemplatePlan } from "@/utils/materialize.js"
import { resolveProjectConfig } from "@/utils/project-config.js"
import {
  resolveTemplateSource,
  type TemplateSource,
  type ResolvedTemplateSource,
} from "@/utils/resolve-template.js"
import {
  resolveManagedTemplateInstallationPlan,
  resolveTemplateInstallationPlan,
} from "@/utils/template-plan.js"
import { readAuth } from "@/lib/auth/store/store.js"
import { ensurePaidPlatformTemplateAccess } from "@/utils/paid-template-access.js"

const output = commandOutput<
  Outcome<{
    payload: {
      packageManager?: PackageManager | null
      ok: true
      slug: string
      dir: string
      ref: string
      installed: boolean
    }
    pm: PackageManagerInfo | null
    needsInstall: boolean
  }>
>({
  success: {
    json: (r) => json(r.payload),
    text: ({ pm, payload, needsInstall }) => {
      const nextDir = relative(process.cwd(), payload.dir) || "."
      return text(
        (!pm && !needsInstall
          ? "No package manager detected (no packageManager field or lockfile).\nSkipping install. Install dependencies manually inside the project directory.\n"
          : "") +
          [
            pc.bold("Next steps"),
            pc.dim(`  cd ${nextDir}`),
            ...(!pm
              ? [pc.dim("  Install dependencies, then run the dev script.")]
              : [
                  ...(needsInstall
                    ? [pc.dim(`  ${getInstallCommand(pm)}`)]
                    : []),
                  pc.dim(`  ${pm.pm} run dev`),
                ]),
          ].join("\n")
      )
    },
  },
})

export const initCommand = command({
  name: "init",
  output,
  handler: async (
    ctx: Invocation,
    slugOrUrl: string,
    destination: string | undefined,
    options: {
      pm?: string
      dir?: string
      ref?: string
      organization?: string
      install: boolean
      force?: boolean
    }
  ) => {
    if (
      destination !== undefined &&
      options.dir !== undefined &&
      resolve(process.cwd(), destination) !==
        resolve(process.cwd(), options.dir)
    ) {
      throw invalidTarget(
        destination,
        `conflicts with --dir "${options.dir}": pass one destination`
      )
    }
    const VALID_PACKAGE_MANAGERS: readonly PackageManager[] = [
      "pnpm",
      "npm",
      "yarn",
      "bun",
    ]
    const isValidPackageManager = (
      value: string
    ): value is PackageManager =>
      VALID_PACKAGE_MANAGERS.some((pm) => pm === value)
    if (options.pm !== undefined && !isValidPackageManager(options.pm)) {
      throw invalidPackageManager(options.pm)
    }
    const resolvePackageManager = (
      requestedPm: string | undefined,
      dir: string
    ): PackageManagerInfo | null => {
      if (requestedPm && isValidPackageManager(requestedPm)) {
        return { pm: requestedPm }
      }
      return detectPackageManager(dir)
    }
    const installDependencies = async (
      invocation: Invocation,
      pm: PackageManagerInfo,
      dir: string
    ) => {
      const install = getInstallCommand(pm)
      const [bin = "npm", ...args] = install.split(" ")
      invocation.progress({ message: `Installing dependencies with ${pm.pm}…` })
      const code = await spawn(bin, args, {
        cwd: dir,
        stdio: invocation.verbose ? "pipe" : "ignore",
        reject: false,
      })
      if (code !== 0) throw installFailed(pm.pm, code, dir)
    }
    const resolveTemplatePlan = async (input: {
      template: TemplateSource
      useCatalog: boolean
      organizationSlug: string | undefined
      accessToken: string | undefined
      ref: string | undefined
    }): Promise<
      Awaited<ReturnType<typeof resolveTemplateInstallationPlan>>
    > => {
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
    const detail = (invocation: Invocation, message: string) => {
      invocation.progress({ detail: true, message })
    }
    const createTemplateProject = async (
      template: TemplateSource,
      useCatalog: boolean,
      organizationSlug: string | undefined,
      accessToken: string | undefined,
      dir: string,
      ref: string | undefined,
      force: boolean,
      invocation: Invocation
    ): Promise<string> => {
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
        detail(
          invocation,
          `Source repository: https://github.com/${repository}`
        )
      else detail(invocation, "Source: managed release archive")
      detail(invocation, `Requested ref: ${resolvedRef ?? "default branch"}`)
      detail(invocation, `Target directory: ${dir}`)
      invocation.progress({
        message: `Downloading template from ${repository}…`,
      })
      const plan = await resolveTemplatePlan({
        template,
        useCatalog,
        organizationSlug,
        accessToken,
        ref: resolvedRef,
      })
      const projectConfig = resolveProjectConfig(plan).match({
        ok: (value) => value,
        err: (error) => {
          throw templateInvalid(template.slug, error.message, error)
        },
      })
      const projectPlan = projectConfig.plan
      detail(
        invocation,
        projectConfig.generated
          ? 'Generated a default "deesse.json"'
          : 'Using the template\'s validated "deesse.json"'
      )
      detail(invocation, `Resolved commit: ${plan.source.revision}`)
      detail(
        invocation,
        `Files selected by deesse-template.json: ${plan.files.length}`
      )
      invocation.progress({ message: "Creating project files…" })
      await materializeTemplatePlan(projectPlan, dir, { force })
      return plan.source.revision
    }
    const loadTemplateState = async (
      invocation: Invocation,
      templateInput: string,
      commandOptions: {
        pm?: string
        dir?: string
        ref?: string
        organization?: string
        install: boolean
        force?: boolean
      }
    ) => {
      let template: TemplateSource
      let directRepository: ResolvedTemplateSource["directRepository"]
      let accessToken: string | undefined
      if (commandOptions.organization) {
        if (/^https?:\/\//i.test(templateInput) || commandOptions.ref)
          throw templateInvalid(
            templateInput,
            "organization templates use a managed release slug and do not accept --ref or GitHub URLs"
          )
        const auth = readAuth()
        if (!auth)
          throw templateInvalid(
            `@${commandOptions.organization}/${templateInput}`,
            "sign in with deessejs auth login and confirm organization access"
          )
        accessToken = auth.access_token
        template = {
          slug: templateInput,
          sourceType: "managed",
          requiresManaged: true,
        }
        directRepository = null
      } else {
        const resolved = await resolveTemplateSource(templateInput)
        template = resolved.template
        directRepository = resolved.directRepository
        accessToken = readAuth()?.access_token
      }
      const projectName =
        directRepository?.repo ?? template.templateSlug ?? template.slug
      const dir = resolve(
        process.cwd(),
        commandOptions.dir ?? `./${projectName}`
      )
      invocation.progress({ message: `Initializing ${projectName}` })
      invocation.progress({
        detail: true,
        message: `Template source: ${directRepository ? "GitHub URL" : "catalog slug"}`,
      })
      const revision = await createTemplateProject(
        template,
        !directRepository,
        commandOptions.organization,
        accessToken,
        dir,
        commandOptions.ref,
        commandOptions.force ?? false,
        invocation
      )
      return { template, dir, revision }
    }

    const { template, dir, revision } = await loadTemplateState(
      ctx,
      slugOrUrl,
      { ...options, dir: destination ?? options.dir }
    )
    const pm = resolvePackageManager(options.pm, dir)
    if (options.install && pm) await installDependencies(ctx, pm, dir)
    if (!options.install)
      ctx.progress({
        detail: true,
        message: "Dependency installation skipped (--no-install)",
      })
    return success({
      payload: {
        ok: true,
        slug: template.slug,
        dir,
        ref: revision,
        installed: !!(options.install && pm),
        ...(options.install ? { packageManager: pm?.pm ?? null } : {}),
      },
      pm,
      needsInstall: !options.install,
    })
  },
})
  .description("Create a project from a template and install dependencies")
  .argument(
    "<slug-or-github-url>",
    "template slug or HTTPS URL to a GitHub repository"
  )
  .argument(
    "[destination]",
    "target directory, e.g. my-app or . (default: ./<template-name>)"
  )
  .option(
    "--pm <name>",
    "override detected package manager (pnpm|npm|yarn|bun)"
  )
  .option("--dir <path>", "target directory; prefer the destination argument")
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
