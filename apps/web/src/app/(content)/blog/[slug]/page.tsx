import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { Separator } from "@workspace/ui/components/separator"
import { WEB_URL } from "@/lib/urls"
import { PostCardGrid } from "@/components/blog/blog-post-grid"
import { PostMeta } from "@/components/blog/post-meta"
import { MdxRenderer } from "@/components/blog/mdx-renderer"
import { TableOfContents } from "@/components/blog/table-of-contents"
import {
  getAdjacentPosts,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/blog/posts"
import { allPosts } from "content-collections"
import { ORG_ID } from "@/lib/seo/organization"
import { buildPersonJsonLd } from "@/lib/seo/person-jsonld"

type Params = { slug: string }

export function generateStaticParams(): Array<Params> {
  return allPosts.map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}
  return {
    title: `${post.title} — Blog`,
    description: post.description,
    authors: post.author ? [{ name: post.author.name }] : [],
    alternates: { canonical: post.url },
    openGraph: {
      type: "article",
      siteName: "DeesseJS",
      locale: "en_US",
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated,
      authors: post.author ? [post.author.name] : [],
      tags: post.tags,
      url: post.url,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<Params>
}) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()

  const related = getRelatedPosts(slug, 3)
  const { prev, next } = getAdjacentPosts(slug)

  return (
    <article className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.description,
            // schema.org expects ISO 8601 timestamps. Our frontmatter
            // stores `date` as `YYYY-MM-DD`, so anchor it at start of
            // day UTC. `updated` falls back to `datePublished` only
            // when the editorial record has no `updated` field; never
            // pretend an article was modified when it was not.
            datePublished: `${post.date}T00:00:00.000Z`,
            dateModified: post.updated
              ? `${post.updated}T00:00:00.000Z`
              : `${post.date}T00:00:00.000Z`,
            inLanguage: "en",
            keywords: post.tags,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `${WEB_URL}${post.url}`,
            },
            url: `${WEB_URL}${post.url}`,
            ...(post.cover
              ? {
                  image: {
                    "@type": "ImageObject",
                    url: post.cover,
                  },
                }
              : {}),
            // Person node uses the same factory as /blog/author/[handle],
            // so the article-side and author-page-side Person share one
            // @id anchor in the crawler graph. See
            // `apps/web/src/lib/seo/person-jsonld.ts`.
            author: post.author ? buildPersonJsonLd(post.author) : undefined,
            publisher: { "@id": ORG_ID },
          }),
        }}
      />

      <Link
        href="/blog"
        className="mb-10 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        Back to blog
      </Link>

      <header className="mx-auto mb-10 flex max-w-4xl flex-col items-center text-center sm:mb-12">
        <h1 className="max-w-4xl text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56">
          {post.title}
        </h1>
        <p className="mt-4 max-w-3xl text-copy-18 leading-relaxed text-pretty text-muted-foreground">
          {post.description}
        </p>
        <div className="mt-6 w-full">
          <PostMeta post={post} centered />
        </div>
      </header>

      {post.cover ? (
        <figure className="mx-auto mb-12 max-w-7xl overflow-hidden rounded-xl border border-border/40 bg-muted">
          <div className="relative aspect-video w-full">
            <Image
              src={post.cover}
              alt={post.title}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 1216px"
            />
          </div>
        </figure>
      ) : null}

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-10 xl:grid-cols-[minmax(0,700px)_260px] xl:justify-center xl:gap-16">
        <div className="min-w-0">
          <MdxRenderer
            id="article-prose"
            code={post.mdxCode}
          />
        </div>
        <aside className="hidden xl:block xl:self-stretch">
          <TableOfContents targetId="article-prose" />
        </aside>
      </div>

      {/* Hidden: redundant with the byline already shown in <PostMeta>
          at the top of the article (date + author + reading time + tags).
          AuthorBio, the import, and the export all stay in place;
          uncomment to reactivate if a future article genuinely needs a
          longer-form author block below the body. */}
      {/* <AuthorBio authors={post.authors} /> */}

      {(prev || next) && (
        <>
          <Separator className="my-12" />
          <nav
            className="grid gap-4 sm:grid-cols-2"
            aria-label="Post navigation"
          >
            {prev ? (
              <Link
                href={prev.url}
                className="group flex flex-col gap-1 rounded-lg border border-border/40 p-4 transition-colors hover:border-foreground/30 hover:bg-muted/30"
              >
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ArrowLeft className="size-3" />
                  Previous
                </span>
                <span className="text-sm font-medium text-foreground/90 group-hover:text-foreground">
                  {prev.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {next ? (
              <Link
                href={next.url}
                className="group flex flex-col gap-1 rounded-lg border border-border/40 p-4 text-right transition-colors hover:border-foreground/30 hover:bg-muted/30"
              >
                <span className="inline-flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  Next
                  <ArrowRight className="size-3" />
                </span>
                <span className="text-sm font-medium text-foreground/90 group-hover:text-foreground">
                  {next.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
          </nav>
        </>
      )}

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">
            Related reading
          </h2>
          <PostCardGrid posts={related} />
        </section>
      )}
    </article>
  )
}
