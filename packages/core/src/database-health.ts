import { probeApplicationDatabase } from "@workspace/database/queries/health/probe"

export async function checkApplicationDatabaseConnection(): Promise<void> {
  await probeApplicationDatabase()
}
