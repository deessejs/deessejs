import { z } from "zod"

/**
 * Page envelope of `GET /api/blog/posts`, as served by
 * `packages/api/src/http/routes/blog.ts`. The caller supplies the item
 * schema, because the route returns the content feed's post shape and each
 * client validates its items against the type it renders.
 */
export const BlogPostsPageV1 = <TPost extends z.ZodType>(post: TPost) =>
  z.object({
    posts: z.array(post),
    hasMore: z.boolean(),
    page: z.number(),
  })
