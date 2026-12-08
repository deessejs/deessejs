import { probeApplicationDatabase } from "@workspace/database/queries/health"

export async function checkApplicationDatabaseConnection(): Promise<void> {
  await probeApplicationDatabase()
}
