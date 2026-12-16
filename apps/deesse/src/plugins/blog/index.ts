import { plugin } from "@/index.js"
import { blogRouter } from "@/plugins/blog/api.js"
import { blogSchema } from "@/plugins/blog/schema.js"

export { blogRouter } from "@/plugins/blog/api.js"
export { blogSchema, type BlogPost, type BlogPostStatus } from "@/plugins/blog/schema.js"

export const blogPlugin = plugin({
  id: "blog",
  handler: () => ({
    database: { schema: blogSchema },
    api: { router: blogRouter },
  }),
})
