import { ArchiveXIcon, CircleAlertIcon, CircleCheckIcon, Clock3Icon, HistoryIcon, LockKeyholeIcon, Undo2Icon } from "lucide-react"
import type { TemplateStatusFilter } from "@/components/organizations/templates/template-table-model"

export function labelStyle(label: string) {
  let hash = 0
  for (const character of label.toLowerCase()) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  }
  return labelPalettes[hash % labelPalettes.length]
}

export const categoryStyles: Record<string, string> = {
  default: "border-border bg-muted text-foreground",
  saas: "border-blue-500/20 bg-blue-500/10 text-blue-800 dark:text-blue-200",
  ai: "border-violet-500/20 bg-violet-500/10 text-violet-800 dark:text-violet-200",
  landing:
    "border-orange-500/20 bg-orange-500/10 text-orange-800 dark:text-orange-200",
  desktop: "border-cyan-500/20 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200",
  docs: "border-indigo-500/20 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200",
  marketing:
    "border-pink-500/20 bg-pink-500/10 text-pink-800 dark:text-pink-200",
  content:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  library:
    "border-slate-500/20 bg-slate-500/10 text-slate-800 dark:text-slate-200",
  "ai-agent":
    "border-purple-500/20 bg-purple-500/10 text-purple-800 dark:text-purple-200",
}

const labelPalettes = [
  "border-blue-500/20 bg-blue-500/5 text-blue-800 dark:text-blue-200",
  "border-violet-500/20 bg-violet-500/5 text-violet-800 dark:text-violet-200",
  "border-emerald-500/20 bg-emerald-500/5 text-emerald-800 dark:text-emerald-200",
  "border-amber-500/20 bg-amber-500/5 text-amber-800 dark:text-amber-200",
  "border-rose-500/20 bg-rose-500/5 text-rose-800 dark:text-rose-200",
  "border-cyan-500/20 bg-cyan-500/5 text-cyan-800 dark:text-cyan-200",
]

export const statusLabels: Record<TemplateStatusFilter, string> = {
  published: "Published",
  "update-in-review": "Update in review",
  "in-review": "Awaiting review",
  "changes-requested": "Changes requested",
  private: "Private",
  removed: "Removed from catalog",
  "previously-published": "Previously published",
  withdrawn: "Withdrawn",
}

export const statusConfig: Record<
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
