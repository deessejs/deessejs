import type { deesse } from "../index.js"

type Assert<T extends true> = T
type ProductSession = typeof deesse.auth.$Infer.Session.session

type OrganizationSessionFieldIsInferred = Assert<
  "activeOrganizationId" extends keyof ProductSession ? true : false
>
