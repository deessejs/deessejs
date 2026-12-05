import Link from "next/link"
import { ArrowRight, Clock } from "lucide-react"
import { allKbGuides, allKbTopics } from "content-collections"

import { Card } from "@workspace/ui/components/card"
import { CardDescription, CardHeader } from "@workspace/ui/components/card"

import { GuideProductPill } from "@/components/knowledge-base/badges"
import { AuthorAvatarLink } from "@/components/blog/author-avatar"

export function KbSectionHeading({
  eyebrow,
  title,
  aside,
}: {
  eyebrow: string
  title: string
  aside?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-2 p-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        <p className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {title}
        </h2>
      </div>
      {aside ? (
        <div className="text-copy-14 text-muted-foreground">{aside}</div>
      ) : null}
    </header>
  )
}

export function KbTopicCard({
  topic,
  guidesCount,
}: {
  topic: (typeof allKbTopics)[number]
  guidesCount: number
}) {
  return (
    <li className="h-full">
      <Link
        href={`/knowledge-base/topics/${topic.slug}`}
        aria-label={`Browse the ${topic.title} topic`}
        className="group flex h-full flex-col focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
      >
        <Card className="flex w-full flex-1 flex-col rounded-none border-0 bg-background ring-0 transition-colors group-focus-within:bg-accent/30 group-hover:bg-accent/30">
          <CardHeader className="gap-3">
            <h3 className="text-xl font-medium tracking-tight text-balance text-foreground">
              {topic.title}
            </h3>
            <CardDescription className="text-sm text-pretty text-muted-foreground">
              {topic.description}
            </CardDescription>
          </CardHeader>
          <div className="mt-auto flex items-center justify-between px-6 text-xs text-muted-foreground">
            <span>
              {guidesCount} {guidesCount === 1 ? "guide" : "guides"}
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-1"
            />
          </div>
        </Card>
      </Link>
    </li>
  )
}

export function KbGuideCardCompact({
  guide,
}: {
  guide: (typeof allKbGuides)[number]
}) {
  return (
    <li className="h-full">
      <Link
        href={`/knowledge-base/guides/${guide.slug}`}
        aria-label={`Read the ${guide.title} guide`}
        className="group flex h-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
      >
        <Card className="flex w-full flex-1 flex-col rounded-none border-0 bg-background ring-0 transition-colors group-focus-within:bg-accent/30 group-hover:bg-accent/30">
          <CardHeader className="gap-3">
            <div className="flex items-start justify-between gap-3">
              {guide.date ? (
                <div className="relative z-10 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <time dateTime={guide.date}>{guide.date}</time>
                </div>
              ) : (
                <div />
              )}
              {guide.products.length > 0 ? (
                <div className="relative z-10 flex flex-wrap justify-end gap-1.5">
                  {guide.products.slice(0, 3).map((product) => (
                    <GuideProductPill key={product}>{product}</GuideProductPill>
                  ))}
                </div>
              ) : null}
            </div>
            <h3 className="mt-1 text-xl font-medium tracking-tight text-balance text-foreground">
              {guide.title}
            </h3>
            <CardDescription className="mt-2 line-clamp-3 text-sm text-muted-foreground">
              {guide.description}
            </CardDescription>
          </CardHeader>
          <div className="mt-auto px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1">
                {guide.author ? (
                  <span className="inline-flex items-center gap-2">
                    <AuthorAvatarLink
                      author={guide.author}
                      size={20}
                      asLink={false}
                    />
                    <span className="text-xs text-foreground">
                      {guide.author.name}
                    </span>
                    {guide.author.role ? (
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        {guide.author.role}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </div>
              {guide.readingTime ? (
                <div className="flex flex-wrap items-center justify-end gap-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock aria-hidden="true" className="size-3" />
                    {guide.readingTime} min read
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </Card>
      </Link>
    </li>
  )
}
