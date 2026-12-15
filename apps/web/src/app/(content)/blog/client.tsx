"use client"

import type { ComponentProps } from "react"
import { API_BASE_PATH } from "@workspace/api/base-path"
import { BlogSearch } from "@/components/blog/blog-search-view"
import type { Post } from "@/lib/blog/types"

export function BlogSearchClient({
  apiBaseUrl,
  ...props
}: Omit<ComponentProps<typeof BlogSearch>, "onLoadMore"> & {
  apiBaseUrl: string
}) {
  return (
    <BlogSearch
      {...props}
      onLoadMore={(page, tag) => loadMoreBlogPosts(apiBaseUrl, page, tag)}
    />
  )
}

async function loadMoreBlogPosts(
  apiBaseUrl: string,
  page: number,
  tag?: string
): Promise<Post[]> {
  if (!Number.isSafeInteger(page) || page < 1) throw new Error("Invalid page")
  const url = new URL(`${API_BASE_PATH}/blog/posts`, apiBaseUrl)
  url.searchParams.set("page", String(page))
  if (tag) url.searchParams.set("tag", tag)

  const response = await fetch(url)
  if (!response.ok) throw new Error("Could not load posts")
  const result: { posts: Post[] } = await response.json()
  return result.posts
}
