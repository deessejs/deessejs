import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const INTERNAL_UNPUBLISHED_PATH = "apps/deesse/scripts/packed-consumer-check.mjs"

export function changesetRequiredPaths(paths) {
  return [...new Set(paths.filter((path) => path && path !== INTERNAL_UNPUBLISHED_PATH))].sort()
}

function main() {
  const paths = readFileSync(0, "utf8").split(/\r?\n/)
  process.stdout.write(changesetRequiredPaths(paths).join("\n"))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
