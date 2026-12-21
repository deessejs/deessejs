import { rewriteImports } from "@/shadcn-registry/rewrite-imports.js"

type Args = {
  name: string
  title: string
  description: string
  /**
   * The item's source content, captured at build time. Inlining
   * keeps the registry self-contained — no `process.cwd()` walk,
   * no runtime `readFileSync` against `packages/ui/src/...` —
   * which means the deployable server bundle survives both
   * Vercel's `/var/task` cwd and any future workspace-relative
   * packaging change.
   */
  source: string
  target: string
  type?: "registry:ui" | "registry:block"
  path?: string
  dependencies?: string[]
  registryDependencies?: string[]
  categories?: string[]
}

export type RegistryCatalogueItem<T extends "registry:ui" | "registry:block" = "registry:ui" | "registry:block"> = {
  $schema: "https://ui.shadcn.com/schema/registry-item.json"
  name: string
  type: T
  title: string
  description: string
  dependencies: string[]
  registryDependencies: string[]
  categories?: string[]
  files: {
    path: string
    content: string
    type: T
    target: string
  }[]
}

/**
 * Builds a registry-item JSON object for a single-file
 * `registry:ui` item. Source content is inlined in
 * `apps/web/src/registry/items/<name>.ts` and imports are
 * rewritten to shadcn-standard paths (`@/components/ui/<X>`,
 * `@/lib/utils`) on the way out, so consumers can paste it
 * into a stock shadcn project without any `@workspace/ui`
 * dependency.
 *
 * Multi-file `registry:block` items will get a sibling helper
 * in V2.
 */
function buildRegistryItem<T extends "registry:ui" | "registry:block">(
  args: Omit<Args, "type"> & { type: T },
): RegistryCatalogueItem<T> {
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: args.name,
    type: args.type,
    title: args.title,
    description: args.description,
    dependencies: args.dependencies ?? [],
    registryDependencies: args.registryDependencies ?? [],
    ...(args.categories ? { categories: args.categories } : {}),
    files: [
      {
        path: args.path ?? `components/marketing/${args.name}.tsx`,
        content: rewriteImports(args.source),
        type: args.type,
        target: args.target,
      },
    ],
  }
}

export function registryItem(args: Omit<Args, "type">): RegistryCatalogueItem<"registry:ui"> {
  return buildRegistryItem({ ...args, type: "registry:ui" })
}

export function registryBlock(
  args: Omit<Args, "type">,
): RegistryCatalogueItem<"registry:block"> {
  return buildRegistryItem({
    ...args,
    type: "registry:block",
    path: `components/sections/${args.name}.tsx`,
  })
}
