import type { Session } from "better-auth/react"
import { type ApiRouter, type ApiClient } from "@workspace/api/router"
import type { Organization } from "@workspace/database/schema"
import { Button } from "@workspace/ui/components/button"

export function SessionPanel(props: {
  session: Session
  router: ApiRouter
  client: ApiClient
  org: Organization
}) {
  return <Button>{props.session.id}</Button>
}
