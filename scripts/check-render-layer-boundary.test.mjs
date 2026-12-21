import assert from "node:assert/strict"
import { dirname, join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { checkRenderLayerBoundary, exportTarget } from "./check-render-layer-boundary.mjs"

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "tests", "render-layer-boundary", "fixtures")

function check(name) {
  return checkRenderLayerBoundary(join(fixtures, name))
}

function findings(result) {
  return result.violations.map((violation) => ({ module: violation.module, kind: violation.kind }))
}

test("wildcard exports substitute every target wildcard", () => {
  assert.equal(exportTarget({ "./feature/*": "./src/*/index-*.js" }, "./feature/cards"), "./src/cards/index-cards.js")
})

test("unsupported or ambiguous wildcard exports are unresolved", () => {
  assert.equal(exportTarget({ "./feature/**": "./src/*.js" }, "./feature/cards"), undefined)
  assert.equal(exportTarget({ "./*/cards": "./src/*.js", "./feature/*": "./other/*.js" }, "./feature/cards"), undefined)
})

test("type-only imports pass and are reported, including forbidden targets", () => {
  const result = check("pass-type-only")
  assert.deepEqual(result.violations, [])
  assert.equal(result.typeOnly.length, 3)
  assert.ok(result.typeOnly.some((edge) => edge.specifier === "better-auth/react"))
  assert.ok(result.typeOnly.some((edge) => edge.specifier === "@workspace/database/schema"))
})

test("type-only auth import passes", () => {
  const result = check("pass-type-only-auth")
  assert.deepEqual(result.violations, [])
  assert.deepEqual(result.typeOnly.map((edge) => edge.specifier), ["@workspace/auth"])
})

test("pure constant imports pass", () => {
  assert.deepEqual(check("pass-constant").violations, [])
})

test("navigation imports pass", () => {
  assert.deepEqual(check("pass-navigation").violations, [])
})

test("shared UI primitives pass", () => {
  assert.deepEqual(check("pass-ui-primitive").violations, [])
})

test("a container outside components may call services", () => {
  const result = check("pass-container-outside-components")
  assert.deepEqual(result.violations, [])
  assert.deepEqual(result.components, ["apps/app/components/sidebar-shell.tsx"])
})

test("a direct forbidden import fails", () => {
  assert.deepEqual(findings(check("fail-direct")), [{ module: "apps/app/components/direct.tsx", kind: "forbidden-import" }])
})

test("a transitive path through a local hook fails", () => {
  const [violation] = check("fail-transitive-hook").violations
  assert.equal(violation.module, "apps/app/hooks/use-items.ts")
  assert.equal(violation.kind, "forbidden-import")
  assert.deepEqual(violation.chain, ["apps/app/components/item-list.tsx", "apps/app/hooks/use-items.ts"])
})

test("a transitive path through a barrel re-export fails", () => {
  const [violation] = check("fail-barrel").violations
  assert.equal(violation.module, "apps/app/lib/organization-loader.ts")
  assert.equal(violation.kind, "forbidden-import")
  assert.deepEqual(violation.chain, [
    "apps/app/components/org-card.tsx",
    "apps/app/lib/data.ts",
    "apps/app/lib/organization-loader.ts",
  ])
})

test("a path through a relative import fails", () => {
  assert.deepEqual(findings(check("fail-relative-path")), [{ module: "apps/app/lib/ping.ts", kind: "forbidden-import" }])
})

test("a dynamic import of a forbidden target fails", () => {
  assert.deepEqual(findings(check("fail-dynamic-import")), [
    { module: "apps/app/components/lazy-admin.tsx", kind: "forbidden-import" },
  ])
})

test("a dynamic import with a computed specifier fails because it cannot be verified", () => {
  assert.deepEqual(findings(check("fail-computed-specifier")), [
    { module: "apps/app/components/computed.tsx", kind: "computed-specifier" },
  ])
})

test("direct and transitive networking fail", () => {
  assert.deepEqual(findings(check("fail-network")), [
    { module: "apps/web/src/components/fetch-button.tsx", kind: "network" },
    { module: "apps/web/src/hooks/use-loader.ts", kind: "network" },
  ])
})

test("each forbidden target family fails", () => {
  const families = [
    "apps/app/components/families/product-api.tsx",
    "apps/app/components/families/auth-package.tsx",
    "apps/app/components/families/database-package.tsx",
    "apps/app/components/families/env-server.tsx",
    "apps/app/components/families/orpc-client.tsx",
    "apps/app/components/families/better-auth-react.tsx",
    "apps/app/components/families/better-auth-client-plugin.tsx",
    "apps/app/components/families/better-auth-scoped-client.tsx",
    "apps/app/components/families/react-query.tsx",
    "apps/app/components/families/next-headers.tsx",
    "apps/app/components/families/server-only.tsx",
    "apps/app/components/families/drizzle.tsx",
    "apps/app/components/families/postgres.tsx",
    "apps/app/components/families/app-client-facade.tsx",
    "apps/app/components/families/app-orpc-browser.tsx",
    "apps/app/components/families/app-auth-client.tsx",
    "apps/web/src/components/families/web-orpc.tsx",
    "apps/web/src/components/families/web-auth-client.tsx",
  ]
  const result = check("fail-families")
  assert.deepEqual(
    result.violations
      .filter((violation) => violation.kind === "forbidden-import")
      .map((violation) => violation.module)
      .sort(),
    [...families].sort()
  )
  assert.deepEqual(
    result.violations
      .filter((violation) => violation.kind === "network")
      .map((violation) => violation.module)
      .sort(),
    ["apps/app/components/families/fetch-call.tsx", "apps/app/components/families/xhr-constructor.tsx"]
  )
})

test("a component importing a use server module fails", () => {
  assert.deepEqual(findings(check("fail-server-action")), [{ module: "apps/app/lib/save-item.ts", kind: "server-action" }])
})

test("a component declaring an inline server action fails", () => {
  assert.deepEqual(findings(check("fail-server-action-inline")), [
    { module: "apps/app/components/inline-action.tsx", kind: "server-action" },
  ])
})

test("a use client module passes", () => {
  assert.deepEqual(check("pass-use-client").violations, [])
})

test("a sendBeacon call fails", () => {
  assert.deepEqual(findings(check("fail-network-beacon")), [{ module: "apps/web/src/components/beacon.tsx", kind: "network" }])
})

test("a network client library import fails", () => {
  assert.deepEqual(findings(check("fail-network-library")), [
    { module: "apps/app/components/item-loader.tsx", kind: "forbidden-import" },
  ])
})
