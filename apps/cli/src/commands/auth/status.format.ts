import type { StoredAuth } from "../../lib/auth/store/store.js"

export const formatStored = (
  stored: Pick<StoredAuth, "user" | "fetchedAt">
): string => {
  const userBits: string[] = []
  if (stored.user.email) userBits.push(stored.user.email)
  if (stored.user.name) userBits.push(stored.user.name)
  if (stored.user.id) userBits.push(`(${stored.user.id})`)
  const who = userBits.length > 0 ? userBits.join(" ") : "unknown user"
  const when = new Date(stored.fetchedAt).toLocaleString()
  return `${who}, token fetched ${when}`
}
