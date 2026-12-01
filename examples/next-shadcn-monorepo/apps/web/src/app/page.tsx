import { headers } from "next/headers"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@deesse-example/ui/components/card"
import { PostsConsole } from "@/components/posts-console"
import { deesse } from "@deesse-config"

export default async function HomePage() {
  const requestHeaders = await headers()
  const initialPosts = await deesse.api.posts.list({ input: undefined, headers: requestHeaders })

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-5xl content-start gap-8 px-6 py-16">
      <header className="grid gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">DeesseJS example</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Next.js host, shared framework runtime</h1>
        <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
          This page calls the same Deesse instance that serves Better Auth and the typed posts API.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Try the runtime</CardTitle>
          <CardDescription>Sign up, check a username, inspect your session, and create a post.</CardDescription>
        </CardHeader>
        <CardContent>
          <PostsConsole initialPosts={initialPosts} />
        </CardContent>
      </Card>
    </main>
  )
}
