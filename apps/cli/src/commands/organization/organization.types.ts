import type { Outcome } from "../../output/lifecycle.js"
import type { Organization } from "../../api/organizations.js"

type Membership = Organization & { role: string }
export type ExecuteOrganizationCreate = (
  _: unknown,
  name: string
) => Promise<Outcome<{ organization: Membership }>>

export type ExecuteOrganizationCurrent = () => Promise<
  Outcome<
    | { status: "unset" }
    | { status: "stale" }
    | {
    status: "active"
    organization: Membership
    }
  >
>

export type ExecuteOrganizationInfo = (
  _: unknown,
  slug: string
) => Promise<Outcome<{ organization: Membership }>>

export type ExecuteOrganizationList = () => Promise<
  Outcome<{
    organizations: (Organization & { active: boolean })[]
    activeOrganizationStatus: "active" | "stale" | "unset"
  }>
>

export type ExecuteOrganizationUse = (
  _: unknown,
  slug: string
) => Promise<Outcome<{ status: "active"; organization: Organization }>>
