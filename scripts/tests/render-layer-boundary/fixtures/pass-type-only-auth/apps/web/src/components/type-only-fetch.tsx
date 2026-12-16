import type { Session } from "@workspace/auth"

export function TypeOnlyFetch(props: { session: Session }) {
  return <p>{props.session.id}</p>
}
