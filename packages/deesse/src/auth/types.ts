import type { auth } from "../index.js"

export type Session = typeof auth.$Infer.Session.session & {
  activeOrganizationId?: string | null
}

export type User = typeof auth.$Infer.Session.user & {
  role: string | null
  banned: boolean | null
  banReason: string | null
  banExpires: Date | null
}
