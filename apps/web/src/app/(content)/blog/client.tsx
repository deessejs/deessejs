"use client"

import type { ComponentProps } from "react"
import { getBlogPostsPage } from "@workspace/api/client/web"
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
  const result = await getBlogPostsPage<Post>(apiBaseUrl, { page, tag })
  return [...result.posts]
}
