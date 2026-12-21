import { loadOrganization } from "@/lib/data"

export function OrgCard() {
  return <p>{typeof loadOrganization}</p>
}
