export const recoveryDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

export type ManagedDatabaseDetailItem = {
  environment: string
  name: string
  status: string
  regionId: string
  canDelete: boolean
  latestOperationType?: string | null
  latestOperationErrorCode?: string | null
  recoveryExpiresAt?: string | null
}
export type ManagedDatabaseSection = "overview" | "connection" | "data"
