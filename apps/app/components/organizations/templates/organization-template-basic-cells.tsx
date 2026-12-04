import Image from "next/image"
import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { BoxesIcon, CalendarClockIcon } from "lucide-react"
import { formatCategory, formatFetchedDate, formatLabel } from "./template-table-format.js"
import type { OrganizationTemplate } from "./template-table-model.js"
import { categoryStyles, labelStyle } from "./template-cell-styles.js"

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
