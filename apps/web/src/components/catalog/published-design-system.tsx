import Image from "next/image"
import Link from "next/link"
import {
  getDesignSystemCategory,
  registryItemUrl,
} from "@/lib/published-design-system"
import type { getPublishedDesignSystemItems } from "@/lib/published-design-system"

export type PublishedDesignSystemItem = Awaited<
  ReturnType<typeof getPublishedDesignSystemItems>
>[number]

export function PublishedDesignSystemIndexCards({
  items,
}: {
  items: PublishedDesignSystemItem[]
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const category = getDesignSystemCategory(item)
        const path = item.kind === "component" ? "components" : "sections"
        return (
          <li className="rounded-lg border p-5" key={item.name}>
            <p className="mb-2 text-xs text-muted-foreground">
              <Link
                href={`/${path}/${category}`}
                className="underline-offset-4 hover:underline"
              >
                {category}
              </Link>
            </p>
            <Link
              className="font-medium underline-offset-4 hover:underline"
              href={`/${path}/${category}/${item.name}`}
            >
              {item.title}
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              {item.description}
            </p>
            <Link
              className="mt-4 inline-block text-sm underline"
              href={registryItemUrl(item)}
            >
              View install payload
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function PublishedDesignSystemHeader({
  category,
  item,
}: {
  category: string
  item: PublishedDesignSystemItem
}) {
  return (
    <header className="border-b border-border px-6 py-16 lg:px-10">
      <p className="text-label-13 text-muted-foreground uppercase">
        {category}
      </p>
      <h1 className="mt-3 text-heading-40 font-medium">{item.title}</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">{item.description}</p>
    </header>
  )
}

export function PublishedDesignSystemCards({
  items,
}: {
  items: PublishedDesignSystemItem[]
}) {
  return (
    <ul className="mx-auto grid max-w-7xl gap-4 px-6 py-10 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const category = getDesignSystemCategory(item)
        const path = item.kind === "component" ? "components" : "sections"
        return (
          <li className="rounded-lg border p-5" key={item.name}>
            <Link
              className="font-medium underline-offset-4 hover:underline"
              href={`/${path}/${category}/${item.name}`}
            >
              {item.title}
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              {item.description}
            </p>
            <Link
              className="mt-4 inline-block text-sm underline"
              href={registryItemUrl(item)}
            >
              View install payload
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function PublishedDesignSystemDetail({
  item,
}: {
  item: PublishedDesignSystemItem
}) {
  const installUrl = registryItemUrl(item)
  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {item.previewImageUrl && (
        <Image
          src={item.previewImageUrl}
          alt={`Static preview of ${item.title}`}
          width={1200}
          height={675}
          unoptimized
          className="mb-8 h-auto w-full rounded-lg border"
        />
      )}
      <p className="mb-3 text-sm">
        Install this published registry item in a shadcn project:
      </p>
      <pre className="overflow-x-auto rounded-lg border bg-muted p-4 text-sm">
        <code>{`pnpm dlx shadcn@latest add ${installUrl}`}</code>
      </pre>
      <Link className="mt-3 inline-block text-sm underline" href={installUrl}>
        Open registry JSON payload
      </Link>
      <pre className="mt-6 overflow-x-auto rounded-lg border bg-muted p-5 text-sm">
        <code>
          {item.files
            .map((file) => `// ${file.path}\n${file.content}`)
            .join("\n")}
        </code>
      </pre>
    </section>
  )
}
