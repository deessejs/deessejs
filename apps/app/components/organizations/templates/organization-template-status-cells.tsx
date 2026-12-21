import {
  ArchiveXIcon, CircleAlertIcon, CircleCheckIcon, Clock3Icon, HistoryIcon,
  LockKeyholeIcon, Undo2Icon,
} from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@workspace/ui/components/tooltip"
import { getTemplateStatuses, type OrganizationTemplate, type TemplateStatusFilter } from "@/components/organizations/templates/template-table-model"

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
const statusLabels: Record<TemplateStatusFilter, string> = {
  published: "Published",
  "update-in-review": "Update in review",
  "in-review": "Awaiting review",
  "changes-requested": "Changes requested",
  private: "Private",
  removed: "Removed from catalog",
  "previously-published": "Previously published",
  withdrawn: "Withdrawn",
}

const statusConfig: Record<
  TemplateStatusFilter,
  { label: string; icon: typeof CircleCheckIcon; className: string }
> = {
  published: {
    label: statusLabels.published,
    icon: CircleCheckIcon,
    className:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  },
  "update-in-review": {
    label: statusLabels["update-in-review"],
    icon: Clock3Icon,
    className:
      "border-blue-500/20 bg-blue-500/10 text-blue-800 dark:text-blue-200",
  },
  "in-review": {
    label: statusLabels["in-review"],
    icon: Clock3Icon,
    className:
      "border-blue-500/20 bg-blue-500/10 text-blue-800 dark:text-blue-200",
  },
  "changes-requested": {
    label: statusLabels["changes-requested"],
    icon: CircleAlertIcon,
    className:
      "border-amber-500/20 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  },
  private: {
    label: statusLabels.private,
    icon: LockKeyholeIcon,
    className: "border-border bg-muted text-foreground",
  },
  removed: {
    label: statusLabels.removed,
    icon: ArchiveXIcon,
    className: "border-border bg-muted text-muted-foreground",
  },
  "previously-published": {
    label: statusLabels["previously-published"],
    icon: HistoryIcon,
    className: "border-border bg-muted text-muted-foreground",
  },
  withdrawn: {
    label: statusLabels.withdrawn,
    icon: Undo2Icon,
    className: "border-border bg-muted text-muted-foreground",
  },
}
