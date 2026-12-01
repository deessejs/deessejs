import { Badge } from "@workspace/ui/components/badge"

export const TemplateProBadge = ({ access }: { access?: "free" | "paid" }) =>
  access === "paid" ? <Badge variant="secondary">Pro</Badge> : null
