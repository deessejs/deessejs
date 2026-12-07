import Image from "next/image"
import Link from "next/link"
import { ExternalLink } from "lucide-react"

import { Card } from "@workspace/ui/components/card"

import { STACK_PROVIDERS } from "@/lib/seo/stack"

export function StackProviderCard({
  provider,
}: {
  provider: (typeof STACK_PROVIDERS)[number]
}) {
  return (
    <Link
      id={`stack-${provider.slug}`}
      href={provider.homepage}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${provider.name} homepage (opens in a new tab)`}
      className="group block focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
    >
      <Card className="flex h-full flex-col gap-3 p-5 transition-colors group-hover:bg-accent/30 group-focus-visible:bg-accent/30">
        <header className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background p-1.5"
          >
            <Image
              src={`/logos/${provider.logo}.svg`}
              alt=""
              width={24}
              height={24}
              className="size-6 dark:invert"
            />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="text-label-14 font-semibold tracking-tight text-foreground transition-colors group-hover:text-foreground/80">
              {provider.name}
            </span>
            <span className="text-label-13 text-muted-foreground">
              {provider.role}
            </span>
          </div>
        </header>
        <p className="text-copy-13 leading-6 text-muted-foreground [&:not(:first-child)]:mt-0">
          {provider.blurb}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 text-label-13 text-muted-foreground transition-colors group-hover:text-foreground">
          <ExternalLink className="size-3 shrink-0" aria-hidden />
          Visit homepage
        </span>
      </Card>
    </Link>
  )
}
