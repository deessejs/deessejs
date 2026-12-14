import { createDeesse, type DatabaseAdapter } from "deesse"
import { admin } from "deesse/plugins/admin"
import { AdminPage } from "deesse/plugins/admin/next"
import { blogAdminPages } from "deesse/plugins/blog/admin"
import { blogPlugin } from "deesse/plugins/blog"

declare const database: DatabaseAdapter

const adminPlugin = admin({ pages: [...blogAdminPages] })
const runtime = createDeesse({
  database,
  auth: {
    baseURL: "https://example.test",
    secret: "consumer-test-secret-that-is-long-enough",
  },
  plugins: [blogPlugin(), adminPlugin],
})

const page = <AdminPage runtime={runtime} path="/" signInPath="/login" />
void page

type Assert<T extends true> = T
type AssertFalse<T extends false> = T
export type PositiveGetSessionInference = Assert<"getSession" extends keyof typeof runtime.auth.api ? true : false>
export type NegativeUnknownEndpointInference = AssertFalse<"notAnEndpoint" extends keyof typeof runtime.auth.api ? true : false>

const runtimeWithoutAdmin = createDeesse({
  database,
  auth: {
    baseURL: "https://example.test",
    secret: "consumer-test-secret-that-is-long-enough",
  },
  plugins: [blogPlugin()],
})
export type AdminOnUserRoleInference = Assert<"role" extends keyof typeof runtime.auth.$Infer.Session.user ? true : false>
export type AdminOffUserRoleInference = AssertFalse<"role" extends keyof typeof runtimeWithoutAdmin.auth.$Infer.Session.user ? true : false>
