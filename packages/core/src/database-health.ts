import { probeApplicationDatabase } from "@workspace/database/queries/health/probe"
import { createDatabaseOperationFailedError } from "./errors/index.js"

export async function checkApplicationDatabaseConnection(): Promise<void> {
  try {
    await probeApplicationDatabase()
  } catch (cause) {
    throw createDatabaseOperationFailedError(cause)
  }
}
