import type { getDeesse } from "../index.js"

export type Session = ReturnType<typeof getDeesse>["auth"]["$Infer"]["Session"]["session"]

export type User = ReturnType<typeof getDeesse>["auth"]["$Infer"]["Session"]["user"]
