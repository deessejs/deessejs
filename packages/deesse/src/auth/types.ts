import type { deesse } from "../index.js"

export type Session = typeof deesse.auth.$Infer.Session.session

export type User = typeof deesse.auth.$Infer.Session.user
