import pc from "picocolors"
import type { NormalizedTemplateDescriptorV1 } from "@workspace/registry/v1"

import type { Template } from "../api/index.js"
import type { OrganizationTemplateV1Type } from "@workspace/contracts/v1"
import type {
  BlockCheckResult,
  BlockDescriptorInfo,
} from "../utils/resolve-block-info.js"

export const printTemplatesTable = (templates: Template[]): void => {
  if (templates.length === 0) {
    process.stdout.write(pc.dim("No templates available.\n"))
    return
  }
  const headers = ["slug", "name", "category", "license"]
  const rows = templates.map((t) => [t.slug, t.name, t.category, t.license])
  printAlignedTable([headers, ...rows])
}

export type OrganizationRow = {
  id: string
  name: string
  slug: string
  logo: string | null
  active?: boolean
}

export type OrganizationInfo = OrganizationRow & { role: string }

export const printOrganizationsTable = (
  organizations: OrganizationRow[]
): void => {
  if (organizations.length === 0) {
    process.stdout.write(pc.dim("No organizations found.\n"))
    return
  }
  const rows = organizations.map((organization) => [
    organization.name,
    organization.slug,
    organization.active ? "yes" : "",
  ])
  printAlignedTable([["name", "slug", "active"], ...rows])
}

export const printOrganizationTemplatesTable = (
  templates: OrganizationTemplateV1Type[]
): void => {
  if (templates.length === 0) {
    process.stdout.write(pc.dim("No organization templates found.\n"))
    return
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
  printAlignedTable([headers, ...rows])
}

export const printOrganizationInfo = (organization: OrganizationInfo): void => {
  printKeyValueSection("Organization", [
    ["name", organization.name],
    ["slug", organization.slug],
    ["role", organization.role],
    ["id", organization.id],
    ["logo", organization.logo ?? "(none)"],
  ])
}

export const printTemplateInfo = (
  descriptor: NormalizedTemplateDescriptorV1,
  source: { repository: string }
): void => {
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
  printKeyValueSection("Template descriptor", descriptorLines)
}

export const printBlockInfo = (info: BlockDescriptorInfo): void => {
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
  printKeyValueSection("Block descriptor", descriptorLines)

  console.log()
  printKeyValueSection(
    "Capabilities",
    info.descriptor.provides.map((item) => [
      item.capability,
      `${item.provider} -> package ${item.package}`,
    ])
  )

  console.log()
  for (const [index, output] of info.packages.entries()) {
    if (index > 0) console.log()
    printKeyValueSection(`Package ${output.id}`, [
      ["name", output.name],
      ["path", output.path],
      ["version", output.version ?? "(not set)"],
      ["dependencies", formatDependencies(output.dependencies)],
      ["devDependencies", formatDependencies(output.devDependencies)],
    ])
  }

  if (info.descriptor.install.files.length > 0) {
    console.log()
    printKeyValueSection(
      "Files",
      info.descriptor.install.files.map((file, index) => {
        const target = info.descriptor.install.packages.find(
          (output) => "package" in file.to && output.id === file.to.package
        )
        const destination =
          "package" in file.to
            ? `${target?.path ?? file.to.package}/${file.to.path}`
            : `${file.to.packagePath}/${file.to.path}`
        return [index === 0 ? "copy" : "", `${file.from} -> ${destination}`]
      })
    )
  }

  const environment = info.descriptor.install.environment ?? []
  if (environment.length > 0) {
    console.log()
    printKeyValueSection(
      "Environment",
      environment.map((variable, index) => [
        index === 0 ? "variables" : "",
        `${variable.name} (${variable.required ? "required" : "optional"}${variable.secret ? ", secret" : ""})`,
      ])
    )
  }

  const manualSteps = info.descriptor.install.manualSteps ?? []
  if (manualSteps.length > 0) {
    console.log()
    printKeyValueSection(
      "Manual steps",
      manualSteps.map((step, index) => [index === 0 ? "step" : "", step])
    )
  }
}

export const printBlockCheck = (result: BlockCheckResult): void => {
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
  printKeyValueSection("Block source check", summary)

  if (result.diagnostics.length > 0) {
    console.log()
    printKeyValueSection(
      "Diagnostics",
      result.diagnostics.map((diagnostic, index) => [
        String(index + 1) + ". " + diagnostic.code,
        (diagnostic.path.length > 0 ? diagnostic.path.join(".") + ": " : "") +
          diagnostic.message,
      ])
    )
  }
}

function formatDependencies(dependencies: Record<string, string>): string {
  const entries = Object.entries(dependencies)
  return entries.length
    ? entries.map(([name, version]) => `${name}@${version}`).join(", ")
    : "(none)"
}

const printKeyValueSection = (
  title: string,
  lines: Array<[string, string]>
): void => {
  process.stdout.write(`${pc.bold(title)}\n`)
  const labelWidth = Math.max(...lines.map(([label]) => label.length))
  for (const [label, value] of lines) {
    process.stdout.write(`${pc.dim(label.padEnd(labelWidth))}  ${value}\n`)
  }
}

const printAlignedTable = (rows: string[][]): void => {
  const firstRow = rows[0]
  if (!firstRow) return
  const widths = firstRow.map((_, col) =>
    Math.max(...rows.map((row) => row[col]?.length ?? 0))
  )
  for (const row of rows) {
    process.stdout.write(
      row.map((cell, i) => cell.padEnd(widths[i] ?? 0)).join("  ") + "\n"
    )
  }
}
