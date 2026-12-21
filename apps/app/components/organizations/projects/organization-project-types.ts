export type OrganizationProject = {
  id: string
  name: string
  repositoryFullName: string
  repositoryUrl: string
  repositoryId: string
  isPrivate: boolean
  configurationPath: string
  defaultBranch: string
  status:
    | "valid"
    | "needs_revalidation"
    | "configuration_invalid"
    | "access_unavailable"
    | "check_failed"
  lastCheckedAt: string | null
}
