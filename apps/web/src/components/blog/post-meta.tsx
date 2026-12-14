import Link from "next/link"
import { Calendar, Clock } from "lucide-react"
import { Separator } from "@workspace/ui/components/separator"
import type { Post } from "@/lib/blog/types"
import { TagList } from "@/components/blog/tag-list"

function formatAuthorNames(authors: Post["authors"]): React.ReactNode {
  if (authors.length === 0) return null
  if (authors.length === 1) {
    const first = authors.at(0)
    if (!first) return null
    return (
      <Link
        href={`/blog/author/${encodeURIComponent(first.handle)}`}
        className="transition-colors hover:text-foreground"
      >
        {first.name}
      </Link>
    )
  }
  if (authors.length === 2) {
    const a0 = authors.at(0)
    const a1 = authors.at(1)
    if (!a0 || !a1) return null
    return (
      <>
        <Link
          href={`/blog/author/${encodeURIComponent(a0.handle)}`}
          className="transition-colors hover:text-foreground"
        >
          {a0.name}
        </Link>
        {" and "}
        <Link
          href={`/blog/author/${encodeURIComponent(a1.handle)}`}
          className="transition-colors hover:text-foreground"
        >
          {a1.name}
        </Link>
      </>
    )
  }
  const last = authors.at(-1)
  if (!last) return null
  return (
    <>
      {authors.slice(0, -1).map((a, i) => (
        <span key={a.handle}>
          {i > 0 ? ", " : ""}
          <Link
            href={`/blog/author/${encodeURIComponent(a.handle)}`}
            className="transition-colors hover:text-foreground"
          >
            {a.name}
          </Link>
        </span>
      ))}
      {", and "}
      <Link
        href={`/blog/author/${encodeURIComponent(last.handle)}`}
        className="transition-colors hover:text-foreground"
      >
        {last.name}
      </Link>
    </>
  )
}

export function PostMeta({
  post,
  centered = false,
}: {
  post: Post
  centered?: boolean
}) {
  const authors = post.authors?.length
    ? post.authors
    : post.author
      ? [post.author]
      : []

  return (
    <div
      className={
        centered
          ? "mx-auto flex w-full max-w-3xl flex-col items-center gap-4"
          : "flex flex-col gap-4"
      }
    >
      <div
        className={
          centered
            ? "flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground"
            : "flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"
        }
      >
        <span className="inline-flex items-center gap-2">
          <span className="text-foreground/90">
            by {formatAuthorNames(authors)}
          </span>
        </span>
        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3.5" />
            <time dateTime={post.date}>{post.date}</time>
          </span>
          <Separator orientation="vertical" className="h-3" />
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            {post.readingTime} min read
          </span>
        </div>
      </div>
      {post.tags.length > 0 ? (
        <div
          className={
            centered
              ? "flex flex-wrap items-center justify-center gap-2"
              : "flex items-center gap-2"
          }
        >
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Tags
          </span>
          <TagList tags={post.tags} />
        </div>
      ) : null}
    </div>
  )
}
