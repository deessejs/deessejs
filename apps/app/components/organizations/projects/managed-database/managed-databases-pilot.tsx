"use client"

import { useManagedDatabasesPilotPreview } from "@/hooks/admin/use-feature-flag"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export function ManagedDatabasesPilot({ projectId }: { projectId: string }) {
  const preview = useManagedDatabasesPilotPreview(projectId)

  if (preview.isPending)
    return <p>Checking project access and pilot eligibility…</p>
  if (preview.isError) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        This project preview is unavailable. Confirm your project access and ask
        an administrator whether the pilot is open to users.
      </p>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Managed databases pilot</CardTitle>
        <CardDescription>Project: {preview.data.projectName}</CardDescription>
      </CardHeader>
      <CardContent>
        <p>{preview.data.demonstration}</p>
      </CardContent>
    </Card>
  )
}
