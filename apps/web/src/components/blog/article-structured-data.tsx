import { WEB_URL } from "@/lib/urls"
import { ORG_ID } from "@/lib/seo/organization"
import { buildPersonJsonLd } from "@/lib/seo/person-jsonld"
import type { getPostBySlug } from "@/lib/blog/posts"

type Post = NonNullable<ReturnType<typeof getPostBySlug>>

export function ArticleStructuredData({ post }: { post: Post }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.description,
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
          author: post.author ? buildPersonJsonLd(post.author) : undefined,
          publisher: { "@id": ORG_ID },
        }),
      }}
    />
  )
}
