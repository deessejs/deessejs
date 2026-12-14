export type BlogManagementAccess = "allowed" | "unauthenticated" | "forbidden"

/**
 * Resolves access to Blog management procedures from the Better Auth role field.
 * The product's administrator policy is the exact role `admin`, the same rule the
 * Admin page applies. Comma-separated multi-role values do not grant access.
 */
export function resolveBlogManagementAccess(user: { role?: unknown } | null): BlogManagementAccess {
  if (!user) return "unauthenticated"
  return user.role === "admin" ? "allowed" : "forbidden"
}
