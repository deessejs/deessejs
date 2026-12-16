import { ping } from "../lib/ping"

export function RelativePanel() {
  return <p>{ping()}</p>
}
