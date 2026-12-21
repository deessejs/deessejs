"use client"

import Link from "next/link"
import { Clock } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

import { AuthorAvatarLink } from "@/components/blog/author-avatar"
import type { CarouselGuide } from "@/components/marketing/latest-guide-types"

export function LatestGuideCard({
  guide,
  index,
}: {
  guide: CarouselGuide
  index: number
}) {
  return (
    <Link
      href={guide.url}
      className={cn(
        "group flex h-full flex-col overflow-hidden border-r border-border transition-colors hover:bg-accent/40",
        index === 0 && "border-l",
      )}
    >
      <div className="border-t border-border bg-background p-4">
        <div
          aria-hidden
          data-slot={`hero-${guide.slug}`}
          className={cn(
            "origin-bottom-right translate-x-[10%] translate-y-[10%] -rotate-3",
            "aspect-video overflow-hidden rounded-md border bg-background",
          )}
        >
          {guide.hasSnippet ? (
            <div
              className="h-full overflow-hidden p-3 text-xs leading-relaxed [&_pre]:!bg-transparent [&_pre]:!p-0"
              dangerouslySetInnerHTML={{ __html: guide.html }}
            />
          ) : (
            <div className="grid h-full place-items-center text-xs text-muted-foreground">
              <span className="font-mono">{"// preview unavailable"}</span>
            </div>
          )}
        </div>
      </div>
      <div className="relative z-10 flex flex-1 flex-col gap-2 border-t border-border bg-background p-6 lg:p-8">
        <h3 className="!m-0 text-heading-20 tracking-tight text-balance text-foreground lg:text-heading-24">
          {guide.title}
        </h3>
        <p className="!m-0 text-copy-14 leading-6 text-balance text-muted-foreground">
          {guide.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {guide.author ? (
            <span className="inline-flex items-center gap-2">
              <AuthorAvatarLink
                author={{
                  name: guide.author.name,
                  handle: guide.author.handle,
                }}
                size={20}
                asLink={false}
              />
              <span className="text-xs text-foreground">
                {guide.author.name}
              </span>
            </span>
          ) : (
            <span aria-hidden />
          )}
          {guide.readingTime ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock aria-hidden className="size-3" />
              {guide.readingTime} min read
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
