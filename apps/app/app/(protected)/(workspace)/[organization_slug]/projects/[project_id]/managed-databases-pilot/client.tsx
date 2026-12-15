"use client"

import { useManagedDatabasesPilotPreview } from "@/hooks/admin/use-feature-flag"
import { ManagedDatabasesPilot } from "@/components/organizations/projects/managed-database/managed-databases-pilot.tsx"

export function ManagedDatabasesPilotClient({
  projectId,
}: {
  projectId: string
}) {
  const preview = useManagedDatabasesPilotPreview(projectId)
  return <ManagedDatabasesPilot preview={preview} />
}
