import { Badge } from "@workspace/ui/components/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@workspace/ui/components/tooltip"
import { getTemplateStatuses, type OrganizationTemplate, type TemplateStatusFilter } from "./template-table-model.js"
import { statusConfig } from "./template-cell-styles.js"

export function TemplateStatus({
  template,
}: {
  template: OrganizationTemplate
}) {
  const statuses = getTemplateStatuses(template)
  const primary = statuses.includes("published")
    ? "published"
    : (statuses[0] ?? "private")
  const secondary = statuses.filter((status) => status !== primary)

  return (
    <div className="flex items-center gap-1.5">
      <StatusBadge status={primary} />
      {secondary.map((status) => (
        <StatusBadge key={status} status={status} />
      ))}
    </div>
  )
}

function StatusBadge({ status }: { status: TemplateStatusFilter }) {
  const config = statusConfig[status]
  const Icon = config.icon
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={config.label}
          tabIndex={0}
          className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${config.className}`}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent>{config.label}</TooltipContent>
    </Tooltip>
  )
}
