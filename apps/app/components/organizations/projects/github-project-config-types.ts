import type { UseQueryResult } from "@tanstack/react-query"
import type { client } from "@/lib/client"

export type ProjectConfigInspection = Awaited<
  ReturnType<
    typeof client.rpc["githubApp"]["repositories"]["inspectConfiguration"]
  >
>
export type InvalidProjectConfig = Extract<
  ProjectConfigInspection["configuration"],
  { status: "invalid" }
>
export type ProjectConfigInspectionQuery = UseQueryResult<
  ProjectConfigInspection,
  Error
>
