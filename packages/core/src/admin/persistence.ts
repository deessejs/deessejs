import type { User } from "../auth/index.js"
import { findUserById } from "@workspace/database/queries/admin/users"

export async function getCurrentAdminActor(userId: string): Promise<User | null> {
  const actor = await findUserById(userId)
  return actor?.role === "admin" ? actor : null
}

export async function isCurrentGlobalAdmin(userId: string): Promise<boolean> {
  return (await getCurrentAdminActor(userId)) !== null
}
