export type Provider = { name: string; logo: string }

export type Contract = {
  title: string
  description: string
  icon:
    | "auth"
    | "database"
    | "billing"
    | "jobs"
    | "storage"
    | "observability"
    | "cache"
  providers: ReadonlyArray<Provider>
}
