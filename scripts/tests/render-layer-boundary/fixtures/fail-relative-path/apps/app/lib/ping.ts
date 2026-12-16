import { createORPCClient } from "@orpc/client"

export function ping() {
  return typeof createORPCClient
}
