import { makeCliError, type CliError } from "@/errors/index.js"

export const notFound = (slug: string, available: string[]): CliError =>
  makeCliError(
    "not_found",
    `template "${slug}" not found`,
    `available templates: ${available.join(", ")}`
  )
