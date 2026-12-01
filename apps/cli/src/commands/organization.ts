import { Command } from "commander"
import ora from "ora"

import {
  createAuthenticatedORPCClient,
  type ORPCClient,
} from "../api/client.js"
import {
  getActiveOrganizationId,
  getOrganizationRole,
  listOrganizations,
  setActiveOrganization,
  type Organization,
} from "../api/organizations.js"
import { CliError, internal } from "../errors/index.js"
import { printError, printJson } from "../output/index.js"
import {
  printOrganizationInfo,
  printOrganizationsTable,
  printOrganizationTemplatesTable,
} from "../output/table.js"
import { readAuth } from "../lib/auth/store/store.js"
import { organizationSlugFromName } from "../utils/organization-slug.js"
import type {
  OrganizationTemplateV1Type,
  OrganizationTemplateCategoryV1Type,
} from "@workspace/contracts/v1"

type JsonOption = { json?: boolean; verbose?: boolean }
const isJsonOutput = (options: JsonOption): boolean =>
  !options.verbose || !!options.json

type OrganizationSummary = Organization & { role: string }
type ActiveOrganizationState =
  | { status: "active"; organization: Organization }
  | { status: "unset" }
  | { status: "stale" }

const activeOrganizationState = (
  activeOrganizationId: string | null,
  organizations: Organization[]
): ActiveOrganizationState => {
  if (!activeOrganizationId) return { status: "unset" }
  const organization = organizations.find(
    (item) => item.id === activeOrganizationId
  )
  return organization ? { status: "active", organization } : { status: "stale" }
}

const cannotSelectOrganization = (): CliError =>
  new CliError(
    "organization_api_error",
    "The organization could not be selected.",
    "Retry the command, then run `deessejs organization current` to check the server session."
  )

const authRequired = (): CliError =>
  new CliError(
    "auth_required",
    "This command requires an active CLI session.",
    "Run `deessejs auth login` to sign in."
  )

const inaccessibleOrganization = (): CliError =>
  new CliError(
    "organization_not_found",
    "Organization not found or you are not a member.",
    "Run `deessejs organization list` to see your organizations."
  )

const isRecordWithCode = (error: unknown): error is { code: unknown } =>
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
    return new CliError(
      "organization_api_error",
      "This organization already has a template with that slug.",
      "Choose a different --slug value."
    )
  if (code === "TEMPLATE_GITHUB_SOURCE_INVALID")
    return new CliError(
      "organization_api_error",
      "Use a URL to a public GitHub repository.",
      "Check --repository and try again."
    )
  if (code === "TEMPLATE_GITHUB_FETCH_FAILED")
    return new CliError(
      "network_error",
      "GitHub data could not be fetched.",
      "Check the repository URL and retry."
    )
  if (code === "ORGANIZATION_EMAIL_VERIFICATION_REQUIRED") {
    return new CliError(
      "organization_api_error",
      "Verify your email before creating an organization.",
      "Open the verification email for your account, then retry."
    )
  }
  if (
    code === "ORGANIZATION_NAME_INVALID" ||
    code === "ORGANIZATION_SLUG_INVALID"
  ) {
    return new CliError(
      "organization_api_error",
      "That organization name cannot be used.",
      "Choose a different name and try again."
    )
  }
  if (code === "ORGANIZATION_CREATE_IN_PROGRESS") {
    return new CliError(
      "organization_api_error",
      "An organization is already being created for this account.",
      "Wait a moment, then retry."
    )
  }
  if (code === "ORGANIZATION_CREATE_FAILED") {
    return new CliError(
      "organization_api_error",
      "The organization could not be created.",
      "Retry in a moment."
    )
  }
}

const organizationError = (error: unknown): CliError => {
  if (error instanceof CliError) return error
  if (isRecordWithCode(error)) {
    const mapped = organizationErrorFromCode(error.code)
    if (mapped) return mapped
  }
  if (error instanceof TypeError) {
    return new CliError(
      "network_error",
      "Could not reach the DeesseJS API.",
      error.message
    )
  }
  return internal("The organization request failed unexpectedly.")
}

function reportError(error: unknown, json: boolean): never {
  const cliError = organizationError(error)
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

const signedInToken = () => {
  const stored = readAuth()
  if (!stored) throw authRequired()
  return stored.access_token
}

async function reportAction<T>(
  action: () => Promise<T>,
  json: boolean,
  spinner: ReturnType<typeof ora> | null
): Promise<T> {
  try {
    const result = await action()
    spinner?.succeed()
    return result
  } catch (error) {
    spinner?.fail()
    reportError(error, json)
  }
}

const collectLabel = (value: string, previous: string[] = []): string[] => [
  ...previous,
  value,
]

export const completeBeforePrint = (
  complete: () => void,
  print: () => void
): void => {
  complete()
  print()
}

export const organizationListCommand = new Command("list")
  .description("List your organizations")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (options: JsonOption) => {
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Fetching organizations...").start()
    const result = await reportAction(
      async () => {
        const [organizations, activeOrganizationId] = await Promise.all([
          listOrganizations(token),
          getActiveOrganizationId(token),
        ])
        const state = activeOrganizationState(
          activeOrganizationId,
          organizations
        )
        return {
          organizations: organizations.map((organization) => ({
            ...organization,
            active:
              state.status === "active" &&
              state.organization.id === organization.id,
          })),
          activeOrganizationStatus: state.status,
        }
      },
      isJsonOutput(options),
      spinner
    )
    if (isJsonOutput(options)) {
      printJson(result)
    } else {
      printOrganizationsTable(result.organizations)
      if (result.activeOrganizationStatus === "unset") {
        console.log(
          "No active organization is selected. Run `deessejs organization use <slug>`."
        )
      } else if (result.activeOrganizationStatus === "stale") {
        console.log(
          "The active organization is no longer available. Select one with `deessejs organization use <slug>`."
        )
      }
    }
  })

export const organizationUseCommand = new Command("use")
  .description("Set the active organization for this session")
  .argument("<slug>", "organization slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (slug: string, options: JsonOption) => {
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Selecting organization...").start()
    const organization = await reportAction<Organization>(
      async () => {
        const organizations = await listOrganizations(token)
        const organization = organizations.find((item) => item.slug === slug)
        if (!organization) throw inaccessibleOrganization()
        await setActiveOrganization(organization.id, token)
        if ((await getActiveOrganizationId(token)) !== organization.id) {
          throw cannotSelectOrganization()
        }
        return organization
      },
      isJsonOutput(options),
      spinner
    )

    if (isJsonOutput(options)) {
      printJson({ status: "active", organization })
    } else {
      console.log(
        `Active organization: ${organization.name} (${organization.slug}).`
      )
    }
  })

export const organizationCurrentCommand = new Command("current")
  .description("Show the active organization for this session")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (options: JsonOption) => {
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Checking active organization...").start()
    const result = await reportAction(
      async () => {
        const [activeOrganizationId, organizations] = await Promise.all([
          getActiveOrganizationId(token),
          listOrganizations(token),
        ])
        const state = activeOrganizationState(
          activeOrganizationId,
          organizations
        )
        if (state.status !== "active") return state
        const role = await getOrganizationRole(state.organization.id, token)
        return {
          status: "active" as const,
          organization: { ...state.organization, role },
        }
      },
      isJsonOutput(options),
      spinner
    )

    if (isJsonOutput(options)) {
      printJson(result)
    } else if (result.status === "active") {
      console.log("Active organization:")
      printOrganizationInfo(result.organization)
    } else if (result.status === "unset") {
      console.log(
        "No active organization is selected. Run `deessejs organization use <slug>`."
      )
    } else {
      console.log(
        "The active organization is no longer available to this account. Select one with `deessejs organization use <slug>`."
      )
    }
  })

export const organizationInfoCommand = new Command("info")
  .description("Show details for one of your organizations")
  .argument("<slug>", "organization slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (slug: string, options: JsonOption) => {
    let token: string
    try {
      token = signedInToken()
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Fetching organization...").start()
    const organization = await reportAction<OrganizationSummary>(
      async () => {
        const memberships = await listOrganizations(token)
        const memberOrganization = memberships.find(
          (item) => item.slug === slug
        )
        if (!memberOrganization) throw inaccessibleOrganization()
        const role = await getOrganizationRole(memberOrganization.id, token)
        return { ...memberOrganization, role } satisfies OrganizationSummary
      },
      isJsonOutput(options),
      spinner
    )

    if (isJsonOutput(options)) {
      printJson({ organization })
    } else {
      printOrganizationInfo(organization)
    }
  })

export const organizationCreateCommand = new Command("create")
  .description("Create an organization")
  .argument("<name>", "organization display name")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (name: string, options: JsonOption) => {
    let client: ORPCClient
    try {
      client = createAuthenticatedORPCClient(signedInToken())
    } catch (error) {
      reportError(error, isJsonOutput(options))
    }

    const spinner = isJsonOutput(options)
      ? null
      : ora("Creating organization...").start()
    const organization = await reportAction<Organization>(
      () =>
        client.organization.create({
          name,
          slug: organizationSlugFromName(name),
        }),
      isJsonOutput(options),
      spinner
    )
    if (isJsonOutput(options)) {
      printJson({ organization })
    } else {
      console.log(`Created ${organization.name} (${organization.slug}).`)
    }
  })

type OrganizationTemplate = OrganizationTemplateV1Type
type OrganizationTemplateCategory = OrganizationTemplateCategoryV1Type

const organizationTemplateCommand = new Command("template").description(
  "Manage templates owned by an organization"
)

organizationTemplateCommand
  .command("list")
  .description("List templates owned by an organization")
  .argument("<organization-slug>", "organization slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(async (organizationSlug: string, options: JsonOption) => {
    await runOrganizationTemplateAction(
      options,
      "Fetching organization templates...",
      async (client, complete) => {
        const { templates } = await client.organization.templates.list({
          organizationSlug,
        })
        completeBeforePrint(complete, () => {
          if (isJsonOutput(options)) printJson({ templates })
          else printOrganizationTemplatesTable(templates)
        })
      }
    )
  })

organizationTemplateCommand
  .command("info")
  .description("Show an organization-owned template")
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (organizationSlug: string, slug: string, options: JsonOption) => {
      await runOrganizationTemplateAction(
        options,
        "Fetching organization template...",
        async (client, complete) => {
          const { templates } = await client.organization.templates.list({
            organizationSlug,
          })
          const template = templates.find((item) => item.slug === slug)
          if (!template)
            throw new CliError(
              "organization_api_error",
              `Template "${slug}" not found in organization "${organizationSlug}".`
            )
          completeBeforePrint(complete, () => {
            if (isJsonOutput(options)) printJson({ template })
            else printOrganizationTemplateInfo(template)
          })
        }
      )
    }
  )

organizationTemplateCommand
  .command("request-listing")
  .description(
    "Request review for an organization template in the public catalog"
  )
  .argument("<organization-slug>", "organization slug")
  .argument("<template-slug>", "template slug")
  .requiredOption(
    "--confirm-distribution-rights",
    "confirm that the organization may distribute this template"
  )
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (organizationSlug: string, slug: string, options: JsonOption) => {
      await runOrganizationTemplateAction(
        options,
        "Submitting catalog listing request...",
        async (client, complete) => {
          const { templates } = await client.organization.templates.list({
            organizationSlug,
          })
          const template = templates.find((item) => item.slug === slug)
          if (!template)
            throw new CliError(
              "organization_api_error",
              `Template "${slug}" not found in organization "${organizationSlug}".`
            )
          const submission = await client.organization.templates.submit({
            organizationSlug,
            templateId: template.id,
            distributionRightsConfirmed: true,
          })
          completeBeforePrint(complete, () => {
            if (isJsonOutput(options)) printJson({ submission })
            else
              console.log(
                `Catalog listing request submitted for ${slug} at ${submission.sourceCommit}.`
              )
          })
        }
      )
    }
  )

organizationTemplateCommand
  .command("add")
  .description("Add a template to an organization")
  .argument("<organization-slug>", "organization slug")
  .requiredOption("--slug <slug>", "template slug")
  .requiredOption("--name <name>", "display name")
  .option("--repository <url>", "public GitHub repository URL")
  .option("--source <source>", "github or managed", "github")
  .option("--description <text>", "template description")
  .requiredOption("--category <category>", "template category")
  .option(
    "--label <label>",
    "template label (repeat for multiple labels)",
    collectLabel,
    []
  )
  .option("--license <license>", "license fallback")
  .option("--json", "JSON output for scripting")
  .option("--verbose", "show human-readable output")
  .action(
    async (
      organizationSlug: string,
      options: JsonOption & {
        slug: string
        name: string
        repository?: string
        source: "github" | "managed"
        description?: string
        category: OrganizationTemplateCategory
        label?: string[]
        license?: string
      }
    ) => {
      await runOrganizationTemplateAction(
        options,
        "Adding organization template...",
        async (client, complete) => {
          let template: Awaited<
            ReturnType<typeof client.organization.templates.create>
          >
          try {
            template = await client.organization.templates.create({
              organizationSlug,
              slug: options.slug,
              name: options.name,
              sourceType: options.source,
              ...(options.repository
                ? { repositoryUrl: options.repository }
                : {}),
              category: options.category,
              labels: options.label ?? [],
              ...(options.description === undefined
                ? {}
                : { descriptionOverride: options.description }),
              ...(options.license === undefined
                ? {}
                : { licenseFallback: options.license }),
            })
          } catch (error) {
            if (
              isRecordWithCode(error) &&
              error.code === "ORGANIZATION_ACCESS_DENIED"
            ) {
              throw new CliError(
                "organization_api_error",
                "Only organization owners and admins can add templates.",
                "Ask an organization owner or admin to run this command."
              )
            }
            throw error
          }
          completeBeforePrint(complete, () => {
            if (isJsonOutput(options))
              printJson({
                template,
                ownership: "organization",
                publication: "unpublished",
              })
            else
              console.log(
                `Added ${template.name} (${template.slug}) to ${organizationSlug}. It is organization-owned and not publicly published.`
              )
          })
        }
      )
    }
  )

async function runOrganizationTemplateAction(
  options: JsonOption,
  message: string,
  action: (client: ORPCClient, complete: () => void) => Promise<void>
): Promise<void> {
  let client: ORPCClient
  try {
    client = createAuthenticatedORPCClient(signedInToken())
  } catch (error) {
    reportError(error, isJsonOutput(options))
  }
  const spinner = isJsonOutput(options) ? null : ora(message).start()
  await reportAction(
    () => action(client, () => spinner?.succeed()),
    isJsonOutput(options),
    null
  )
}

function printOrganizationTemplateInfo(template: OrganizationTemplate): void {
  console.log(
    `Organization-owned template: ${template.name} (${template.slug})`
  )
  console.log(
    template.canonicalUrl
      ? `Repository: ${template.canonicalUrl}`
      : `Source: managed archive${template.installable ? " (release ready)" : " (not installable until first release)"}`
  )
  console.log(
    `Publication state: ${template.currentlyPublished ? "current" : (template.publication?.publicationState ?? "unpublished")}`
  )
  console.log(
    `Review status: ${template.publication?.reviewStatus ?? "not submitted"}`
  )
  if (template.publication?.reviewReason)
    console.log(`Review reason: ${template.publication.reviewReason}`)
}

export const organizationCommand = new Command("organization")
  .description("Manage your organizations")
  .configureHelp({ sortSubcommands: true })
  .addCommand(organizationListCommand)
  .addCommand(organizationUseCommand)
  .addCommand(organizationCurrentCommand)
  .addCommand(organizationInfoCommand)
  .addCommand(organizationCreateCommand)
  .addCommand(organizationTemplateCommand)
