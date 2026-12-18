import pc from "picocolors"
import type { NormalizedTemplateDescriptorV1 } from "@workspace/registry/v1"

import type { Template } from "@/api/index.js"
import type { OrganizationTemplateV1Type } from "@workspace/contracts/v1"
import type {
  BlockCheckResult,
  BlockDescriptorInfo,
} from "@/utils/resolve-block-info.js"

export const formatTemplatesTable = (templates: Template[]): string => {
  if (templates.length === 0) {
    return pc.dim("No templates available.\n")
  }
  const headers = ["slug", "name", "category", "license"]
  const rows = templates.map((t) => [t.slug, t.name, t.category, t.license])
  return formatAlignedTable([headers, ...rows])
}

export type OrganizationRow = {
  id: string
  name: string
  slug: string
  logo: string | null
  active?: boolean
}

export type OrganizationInfo = OrganizationRow & { role: string }

export const formatOrganizationsTable = (
  organizations: OrganizationRow[]
): string => {
  if (organizations.length === 0) {
    return pc.dim("No organizations found.\n")
  }
  const rows = organizations.map((organization) => [
    organization.name,
    organization.slug,
    organization.active ? "yes" : "",
  ])
  return formatAlignedTable([["name", "slug", "active"], ...rows])
}

export const formatOrganizationTemplatesTable = (
  templates: OrganizationTemplateV1Type[]
): string => {
  if (templates.length === 0) {
    return pc.dim("No organization templates found.\n")
  }
  const headers = ["slug", "name", "source", "release", "publication", "review"]
  const rows = templates.map((template) => [
    template.slug,
    template.name,
    template.sourceType === "managed" ? "managed" : "GitHub",
    template.installable ? "ready" : "not published",
    template.currentlyPublished
      ? "current"
      : (template.publication?.publicationState ?? "unpublished"),
    template.publication?.reviewStatus ?? "not submitted",
  ])
  return formatAlignedTable([headers, ...rows])
}

export const formatOrganizationInfo = (
  organization: OrganizationInfo
): string => {
  return formatKeyValueSection("Organization", [
    ["name", organization.name],
    ["slug", organization.slug],
    ["role", organization.role],
    ["id", organization.id],
    ["logo", organization.logo ?? "(none)"],
  ])
}

export const formatTemplateInfo = (
  descriptor: NormalizedTemplateDescriptorV1,
  source: { repository: string }
): string => {
  const descriptorLines: Array<[string, string]> = [
    ["name", descriptor.name],
    ["title", descriptor.title],
    ["description", descriptor.description],
    ["type", descriptor.type],
    ["version", descriptor.version],
    ["source", source.repository],
  ]
  if (descriptor.author) descriptorLines.push(["author", descriptor.author])
  if (descriptor.license) descriptorLines.push(["license", descriptor.license])
  if (descriptor.category)
    descriptorLines.push(["category", descriptor.category])
  if (descriptor.labels) {
    descriptorLines.push(["labels", descriptor.labels.join(", ") || "(none)"])
  }
  if (descriptor.source?.ref) {
    descriptorLines.push(["manifest ref", descriptor.source.ref])
  }
  return formatKeyValueSection("Template descriptor", descriptorLines)
}

export const formatBlockInfo = (info: BlockDescriptorInfo): string => {
  const source =
    info.source.type === "local"
      ? info.source.path
      : `${info.source.repository}/${info.source.path}@${info.source.revision}`
  const descriptorLines: Array<[string, string]> = [
    ["name", info.descriptor.name],
    ["description", info.descriptor.description],
    ["version", info.descriptor.version],
    ["format version", String(info.descriptor.formatVersion)],
    ["source", source],
  ]
  const sections = [formatKeyValueSection("Block descriptor", descriptorLines)]

  sections.push(
    formatKeyValueSection(
      "Capabilities",
      info.descriptor.provides.map((item) => [
        item.capability,
        `${item.provider} -> package ${item.package}`,
      ])
    )
  )

  for (const output of info.packages) {
    sections.push(
      formatKeyValueSection(`Package ${output.id}`, [
        ["name", output.name],
        ["path", output.path],
        ["version", output.version ?? "(not set)"],
        ["dependencies", formatDependencies(output.dependencies)],
        ["devDependencies", formatDependencies(output.devDependencies)],
      ])
    )
  }

  if (info.descriptor.install.files.length > 0) {
    sections.push(
      formatKeyValueSection(
        "Files",
        info.descriptor.install.files.map((file, index) => {
          return [
            index === 0 ? "copy" : "",
            `${file.from} -> ${blockFileDestination(info, file)}`,
          ]
        })
      )
    )
  }

  const environment = info.descriptor.install.environment ?? []
  if (environment.length > 0) {
    sections.push(
      formatKeyValueSection(
        "Environment",
        environment.map((variable, index) => [
          index === 0 ? "variables" : "",
          `${variable.name} (${variable.required ? "required" : "optional"}${variable.secret ? ", secret" : ""})`,
        ])
      )
    )
  }

  const manualSteps = info.descriptor.install.manualSteps ?? []
  if (manualSteps.length > 0) {
    sections.push(
      formatKeyValueSection(
        "Manual steps",
        manualSteps.map((step, index) => [index === 0 ? "step" : "", step])
      )
    )
  }
  return sections.join("\n")
}

function blockFileDestination(
  info: BlockDescriptorInfo,
  file: BlockDescriptorInfo["descriptor"]["install"]["files"][number]
): string {
  if ("package" in file.to) {
    const packageId = file.to.package
    const target = info.descriptor.install.packages.find(
      (output) => output.id === packageId
    )
    return `${target?.path ?? packageId}/${file.to.path}`
  }
  if ("workspaceApp" in file.to) {
    const app = info.descriptor.install.workspaceApp
    return `${app?.root ?? file.to.workspaceApp}/${app?.defaultName ?? file.to.workspaceApp}/${file.to.path}`
  }
  return `${file.to.packagePath}/${file.to.path}`
}

export const formatBlockCheck = (result: BlockCheckResult): string => {
  const source =
    result.source.type === "local"
      ? result.source.path
      : `${result.source.repository}/${result.source.path}@${result.source.revision}`
  const summary: Array<[string, string]> = [
    ["source", source],
    ["files", `${result.filesChecked}/${result.filesDeclared} checked`],
    ["packages", String(result.packages.length)],
    ["result", result.diagnostics.length === 0 ? "valid" : "invalid"],
  ]
  if (result.descriptor) {
    summary.unshift(["name", result.descriptor.name])
  }
  const sections = [formatKeyValueSection("Block source check", summary)]

  if (result.diagnostics.length > 0) {
    sections.push(
      formatKeyValueSection(
        "Diagnostics",
        result.diagnostics.map((diagnostic, index) => [
          String(index + 1) + ". " + diagnostic.code,
          (diagnostic.path.length > 0 ? diagnostic.path.join(".") + ": " : "") +
            diagnostic.message,
        ])
      )
    )
  }
  return sections.join("\n")
}

function formatDependencies(dependencies: Record<string, string>): string {
  const entries = Object.entries(dependencies)
  return entries.length
    ? entries.map(([name, version]) => `${name}@${version}`).join(", ")
    : "(none)"
}

const formatKeyValueSection = (
  title: string,
  lines: Array<[string, string]>
): string => {
  let result = `${pc.bold(title)}\n`
  const labelWidth = Math.max(...lines.map(([label]) => label.length))
  for (const [label, value] of lines) {
    result += `${pc.dim(label.padEnd(labelWidth))}  ${value}\n`
  }
  return result
}

const formatAlignedTable = (rows: string[][]): string => {
  const firstRow = rows[0]
  if (!firstRow) return ""
  const widths = firstRow.map((_, col) =>
    Math.max(...rows.map((row) => row[col]?.length ?? 0))
  )
  return rows
    .map(
      (row) =>
        row.map((cell, i) => cell.padEnd(widths[i] ?? 0)).join("  ") + "\n"
    )
    .join("")
}
