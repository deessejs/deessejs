import { readdir } from "node:fs/promises"
import { join, relative, sep } from "node:path"
import { pathToFileURL } from "node:url"

async function walk(root, dir, violations) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && [".next", "node_modules"].includes(entry.name)) {
      continue
    }
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === "components" || entry.name === "_components") {
        violations.push(relative(root, path).split(sep).join("/"))
      } else {
        await walk(root, path, violations)
      }
    }
  }
}

export async function findAppRouteComponentFolders(root) {
  const appRoutes = join(root, "apps/app/app")
  const violations = []
  await walk(root, appRoutes, violations)
  return violations.sort()
}

export async function checkAppRouteComponentFolders(root) {
  return {
    violations: await findAppRouteComponentFolders(root),
    root: "apps/app/app",
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const result = await checkAppRouteComponentFolders(process.cwd())
  if (result.violations.length) {
    console.error(
      'Place app components under "apps/app/components", not in directories named "components" or "_components" under apps/app/app.'
    )
    for (const path of result.violations)
      console.error(`Forbidden folder: ${path}`)
    process.exitCode = 1
  }
}
