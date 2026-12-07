import type { User } from "@workspace/auth"
import { findCurrentAdminUser } from "@workspace/database/queries/admin"

export async function getCurrentAdminActor(userId: string): Promise<User | null> {
  return (await findCurrentAdminUser(userId)) as User | null
}

export async function isCurrentGlobalAdmin(userId: string): Promise<boolean> {
  return (await findCurrentAdminUser(userId)) !== null
}
