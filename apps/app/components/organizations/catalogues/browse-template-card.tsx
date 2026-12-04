import Link from "next/link"
import Image from "next/image"
import { Badge } from "@workspace/ui/components/badge"
import { Card } from "@workspace/ui/components/card"
import { WEB_URL } from "@/lib/app-config"
import type { CommunityTemplateSummaryV1Type, TemplateSummaryV1Type } from "@workspace/contracts/v1"

type CatalogTemplate = TemplateSummaryV1Type | CommunityTemplateSummaryV1Type

export function TemplateCard({ template }: { template: CatalogTemplate }) {
  const community = "community" in template && template.community
  const detailPath = community
    ? `/templates/community/${encodeURIComponent(template.organizationSlug)}/${encodeURIComponent(template.templateSlug)}`
    : `/templates/${encodeURIComponent(template.slug)}`
  const imageSrc = template.previewImageUrl
    ? template.previewImageUrl
    : template.image
      ? new URL(template.image, WEB_URL).toString()
      : null
  return (
    <li>
                    <Card className="h-full transition-colors hover:bg-accent/30">
                      <Link
                        href={`${WEB_URL}${detailPath}`}
                        className="flex h-full flex-col rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <div className="relative aspect-video overflow-hidden border-b bg-muted/40">
                          {imageSrc ? (
                            <Image
                              src={imageSrc}
                              alt={`${template.name} preview`}
                              fill
                              unoptimized
                              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="text-lg font-semibold tracking-tight">
                              {template.name}
                            </h2>
                            <div className="flex gap-1.5">
                              {community ? (
                                <Badge variant="secondary">Community</Badge>
                              ) : null}
                              {template.access === "paid" ? (
                                <Badge variant="secondary">Pro</Badge>
                              ) : null}
                              <Badge variant="outline">
                                {template.category}
                              </Badge>
                            </div>
                          </div>
                          <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
                            {template.description}
                          </p>
                          <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                            {template.labels.map((label) => (
                              <Badge key={label} variant="secondary">
                                {label}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </Link>
                    </Card>
    </li>
                )
  )
}
