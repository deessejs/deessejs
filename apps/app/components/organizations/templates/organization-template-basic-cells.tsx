import Image from "next/image"
import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { BoxesIcon, CalendarClockIcon } from "lucide-react"
import type { OrganizationTemplate } from "@/components/organizations/templates/template-table-model"
import { formatCategory, formatFetchedDate, formatLabel } from "@/components/organizations/templates/template-table-format"

export function TemplateThumbnail({
  template,
}: {
  template: OrganizationTemplate
}) {
  const imageUrl = template.previewImageUrl ?? template.imageUrl
  return imageUrl ? (
    <Image
      src={imageUrl}
      alt=""
      width={48}
      height={48}
      sizes="48px"
      unoptimized
      className="size-12 shrink-0 rounded-md border bg-muted object-cover"
    />
  ) : (
    <div
      className="flex size-12 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground"
      aria-hidden
    >
      <BoxesIcon className="size-5" />
    </div>
  )
}

export function TemplateIdentity({
  template,
}: {
  template: OrganizationTemplate
}) {
  const repository =
    template.sourceType === "managed"
      ? "Managed archive"
      : [template.owner, template.repo].filter(Boolean).join("/")

  return (
    <div className="min-w-0">
      {template.canonicalUrl ? (
        <Link
          className="block truncate font-medium underline-offset-4 hover:underline focus-visible:underline"
          href={template.canonicalUrl}
          target="_blank"
          rel="noreferrer"
        >
          {template.name}
        </Link>
      ) : (
        <p className="truncate font-medium">{template.name}</p>
      )}
      <p className="mt-0.5 truncate text-xs text-muted-foreground">
        <span className="font-mono">{template.slug}</span>
        {repository ? <span> · {repository}</span> : null}
        {template.sourceType === "managed" && !template.installable ? (
          <span> · First release not published</span>
        ) : null}
      </p>
    </div>
  )
}

export function TemplateFetchedAt({
  template,
}: {
  template: OrganizationTemplate
}) {
  return template.fetchedAt ? (
    <p className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
      <CalendarClockIcon className="size-3.5 shrink-0" aria-hidden />
      <time dateTime={template.fetchedAt}>
        {formatFetchedDate(template.fetchedAt)}
      </time>
    </p>
  ) : (
    <span className="text-xs whitespace-nowrap text-muted-foreground">
      Not fetched yet
    </span>
  )
}

export function TemplateCategory({
  template,
}: {
  template: OrganizationTemplate
}) {
  return (
    <Badge
      variant="outline"
      className={categoryStyles[template.category] ?? categoryStyles.default}
    >
      {formatCategory(template.category)}
    </Badge>
  )
}

export function TemplateLabels({
  template,
}: {
  template: OrganizationTemplate
}) {
  return (
    <div className="flex min-w-40 flex-wrap items-center gap-1.5">
      {template.labels.slice(0, 4).map((label) => (
        <Badge
          key={label}
          variant="outline"
          title={formatLabel(label)}
          className={labelStyle(label)}
        >
          {formatLabel(label)}
        </Badge>
      ))}
      {template.labels.length > 4 ? (
        <span
          className="text-xs text-muted-foreground"
          title={template.labels.slice(4).map(formatLabel).join(", ")}
        >
          +{template.labels.length - 4} more
        </span>
      ) : null}
    </div>
  )
}
function labelStyle(label: string) {
  let hash = 0
  for (const character of label.toLowerCase()) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  }
  return labelPalettes[hash % labelPalettes.length]
}

const categoryStyles: Record<string, string> = {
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
