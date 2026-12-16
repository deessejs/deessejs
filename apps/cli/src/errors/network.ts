import { makeCliError, type CliError } from "@/errors/index.js"

export const networkError = (detail: string): CliError =>
  makeCliError(
    "network_error",
    `could not reach the templates endpoint`,
    detail
  )
