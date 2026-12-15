import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Badge } from "@workspace/ui/components/badge"
import { BlogSearch } from "@/components/blog/blog-search-view.tsx"
import { FlickeringGrid } from "@/components/marketing/flickering-grid"
import { getPostsByTag } from "@/lib/blog/posts"
import { loadMoreBlogPosts } from "../../../actions"
import { BLOG_TAG_LABELS, getAllTags, isBlogTag } from "@/lib/blog/types"

type Params = { tag: string }
type SearchParams = Promise<{ page?: string | string[] }>

function readPage(params: { page?: string | string[] }) {
  const value = Array.isArray(params.page) ? params.page[0] : params.page
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, 1000) : 1
}

export function generateStaticParams(): Array<Params> {
  return getAllTags().map((tag) => ({ tag: encodeURIComponent(tag) }))
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: SearchParams
}): Promise<Metadata> {
  const { tag } = await params
  const page = readPage(await searchParams)
  const decoded = decodeURIComponent(tag)
  if (!isBlogTag(decoded)) notFound()
  const blogTag = decoded
  const label = BLOG_TAG_LABELS[blogTag]
  const postCount = getPostsByTag(blogTag).length
  const basePath = `/blog/tag/${encodeURIComponent(decoded)}`
  const path = page === 1 ? basePath : `${basePath}?page=${page}`
  return {
    title: label,
    description: `${postCount} ${postCount === 1 ? "post" : "posts"} tagged "${label}" on the DeesseJS blog.`,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      siteName: "DeesseJS",
      locale: "en_US",
      title: `${label} — Blog`,
      description: `Articles tagged ${label}.`,
      url: path,
    },
    twitter: {
      card: "summary",
      title: `${label} — Blog`,
      description: `Articles tagged ${label}.`,
    },
  }
}

export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: SearchParams
}) {
  const { tag } = await params
  const page = readPage(await searchParams)
  const decoded = decodeURIComponent(tag)
  if (!isBlogTag(decoded)) notFound()
  const blogTag = decoded
  const label = BLOG_TAG_LABELS[blogTag]
  const posts = getPostsByTag(blogTag)
  const tags = getAllTags()
  const featured = posts[0] ? [posts[0]] : []

  return (
    <section>
      <header className="relative overflow-hidden border-b border-border">
        <FlickeringGrid
          className="absolute inset-0 z-0 opacity-60"
          squareSize={3}
          gridGap={5}
          flickerChance={0.15}
          maxOpacity={0.18}
          color="rgb(120, 120, 120)"
        />
        <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-16 text-center sm:py-20 lg:py-24">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Tag
          </p>
          <h1 className="text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56">
            {label}
          </h1>
          <p className="max-w-2xl text-copy-18 leading-7 text-balance text-muted-foreground [&:not(:first-child)]:mt-0">
            {posts.length} {posts.length === 1 ? "post" : "posts"} tagged with
            this topic. Subscribe via{" "}
            <Link
              href="/blog/feed.xml"
              className="underline underline-offset-4 hover:text-foreground"
            >
              RSS
            </Link>{" "}
            for the full feed.
          </p>
        </div>
      </header>

      <Suspense fallback={<div className="min-h-20" />}>
        <BlogSearch
          key={`${decoded}:${page}`}
          posts={posts}
          page={page}
          onLoadMore={loadMoreBlogPosts}
          featured={featured}
          topics={
            <nav
              aria-label="Filter by tag"
              className="flex flex-wrap items-center gap-2"
            >
              <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                Topics
              </span>
              <Link href="/blog">
                <Badge
                  variant="outline"
                  className="cursor-pointer transition-colors hover:bg-foreground hover:text-background"
                >
                  All topics
                </Badge>
              </Link>
              {tags.map((t) => {
                const isActive = t === decoded
                return (
                  <Link
                    key={t}
                    href={`/blog/tag/${encodeURIComponent(t)}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Badge
                      variant={isActive ? "default" : "outline"}
                      className={
                        isActive
                          ? "cursor-pointer"
                          : "cursor-pointer transition-colors hover:bg-foreground hover:text-background"
                      }
                    >
                      {t}
                    </Badge>
                  </Link>
                )
              })}
              <Link href="/changelog">
                <Badge
                  variant="outline"
                  className="cursor-pointer transition-colors hover:bg-foreground hover:text-background"
                >
                  Changelog
                </Badge>
              </Link>
            </nav>
          }
        />
      </Suspense>
    </section>
  )
}
