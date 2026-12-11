import { betterAuth } from "better-auth"
import { admin as betterAuthAdmin } from "better-auth/plugins"
import type { deesse } from "../index.js"
import { authPlugins } from "./plugins.js"

type Assert<T extends true> = T
const nativeAuth = betterAuth({ plugins: [betterAuthAdmin(), ...authPlugins] })

type NativeSession = typeof nativeAuth.$Infer.Session.session
type ProductSession = typeof deesse.auth.$Infer.Session.session

type NativeOrganizationSessionFieldIsInferred = Assert<
  "activeOrganizationId" extends keyof NativeSession ? true : false
>
type ProductOrganizationSessionFieldIsInferred = Assert<
  "activeOrganizationId" extends keyof ProductSession ? true : false
>
