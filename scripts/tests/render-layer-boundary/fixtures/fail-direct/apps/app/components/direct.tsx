import { createRouter } from "@workspace/api/router"

export function Direct() {
  return <p>{String(createRouter())}</p>
}
