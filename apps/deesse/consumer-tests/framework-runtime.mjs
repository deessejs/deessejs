import assert from "node:assert/strict"
import { memoryAdapter } from "@better-auth/memory-adapter"
import { createDeesse } from "deesse"
import { admin } from "deesse/plugins/admin"
import { organization } from "deesse/plugins/organization"

const authAdapter = memoryAdapter({ user: [], session: [], account: [], verification: [] })
const database = { database: { capabilities: { transactions: true } }, authAdapter }
const baseURL = "http://localhost:3000"
const secret = "framework-runtime-check-secret-long-enough"
const pluginIds = (runtime) => runtime.auth.options.plugins.map((plugin) => plugin.id)

const both = createDeesse({
  database,
  auth: { baseURL, secret, nextCookies: true },
  plugins: [organization(), admin({ defaultRole: "user", adminRoles: ["admin"] })],
})
assert.deepEqual(pluginIds(both), ["organization", "admin", "next-cookies"], "plugin order follows the plugins list, nextCookies stays last")
assert.ok(Object.hasOwn(both.auth.api, "createOrganization"), "organization endpoints are installed")
assert.ok(Object.hasOwn(both.auth.api, "listUsers"), "admin endpoints are installed")

const organizationOnly = createDeesse({ database, auth: { baseURL, secret }, plugins: [organization()] })
assert.deepEqual(pluginIds(organizationOnly), ["organization"], "no nextCookies entry when the flag is absent")
assert.ok(Object.hasOwn(organizationOnly.auth.api, "createOrganization"))
assert.equal(Object.hasOwn(organizationOnly.auth.api, "listUsers"), false, "admin endpoints are absent without admin")

const adminOnly = createDeesse({ database, auth: { baseURL, secret }, plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] })] })
assert.deepEqual(pluginIds(adminOnly), ["admin"])
assert.equal(Object.hasOwn(adminOnly.auth.api, "createOrganization"), false, "organization endpoints are absent without organization")

console.log("Packed framework runtime checks passed: plugin order, nextCookies gating and endpoint presence")
