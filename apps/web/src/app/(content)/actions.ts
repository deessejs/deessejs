"use server"

import { API_BASE_PATH } from "@workspace/api/base-path"
import { apiBaseUrl } from "@/lib/preview-urls"
import type { Post } from "@/lib/blog/types"

export async function loadMoreBlogPosts(
  page: number,
  tag?: string
): Promise<Post[]> {
  const url = new URL(`${API_BASE_PATH}/blog/posts`, apiBaseUrl)
  url.searchParams.set("page", String(page))
  if (tag) url.searchParams.set("tag", tag)

  const response = await fetch(url)
  if (!response.ok) throw new Error("Could not load posts")
  const result: { posts: Post[] } = await response.json()
  return result.posts
}
