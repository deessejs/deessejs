import { requireAdmin } from "@/lib/admin-auth"
import { ManagedDatabasesFlagControl } from "@/components/admin/managed-databases-flag-control"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export default async function Page() {
  await requireAdmin()
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Feature flags</h1>
        <p className="text-sm text-muted-foreground">
          Control ordinary-user access to the local managed databases pilot.
        </p>
      </header>

      <section aria-labelledby="managed-databases-pilot-heading">
        <Card>
          <CardHeader>
            <CardTitle id="managed-databases-pilot-heading">
              Managed databases pilot
            </CardTitle>
            <CardDescription>
              This controls eligibility for the isolated demo only. Neon gating
              is not live.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-4">
            <ManagedDatabasesFlagControl />
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
