import Image from "next/image"
import Link from "next/link"
import type { Post } from "@/lib/blog/types"

import { PostMeta } from "./post-meta"

export function FeaturedPost({ post }: { post: Post }) {
  return (
    <article className="border-y border-border py-7 sm:py-9 lg:py-12">
      <div
        className={[
          "grid items-center gap-6 sm:gap-8 lg:gap-12",
          post.cover
            ? "lg:grid-cols-[minmax(0,2fr)_minmax(18rem,0.9fr)]"
            : "lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]",
        ].join(" ")}
      >
        {post.cover ? (
          <Link
            href={post.url}
            aria-label={post.title}
            className="group relative block aspect-[1.7] overflow-hidden bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <Image
              src={post.cover}
              alt=""
              fill
              priority
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              sizes="(max-width: 1024px) 100vw, 66vw"
            />
          </Link>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-heading-32 font-medium tracking-tight text-balance sm:text-heading-40">
            <Link
              href={post.url}
              className="underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {post.title}
            </Link>
          </h2>
          <p className="mt-4 text-copy-16 leading-relaxed text-pretty text-muted-foreground">
            {post.description}
          </p>
          <div className="mt-6 border-t border-border pt-4">
            <PostMeta post={post} />
          </div>
        </div>
      </div>
    </article>
  )
}
