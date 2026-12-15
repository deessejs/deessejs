import Image from "next/image"
import Link from "next/link"
import type { getPublishedDesignSystemItems } from "@/lib/published-design-system"

export type PublishedDesignSystemItem = Awaited<
  ReturnType<typeof getPublishedDesignSystemItems>
>[number]

type PublishedFile = PublishedDesignSystemItem["files"][number]
type FileTreeNode = {
  name: string
  fileIndex?: number
  children: FileTreeNode[]
}

function buildFileTree(files: PublishedFile[]): FileTreeNode[] {
  const root: FileTreeNode = { name: "", children: [] }
  for (const [fileIndex, file] of files.entries()) {
    let children = root.children
    const segments = file.path.split("/")
    for (const [index, segment] of segments.entries()) {
      let node = children.find((entry) => entry.name === segment)
      if (!node) {
        node = { name: segment, children: [] }
        children.push(node)
      }
      if (index === segments.length - 1) node.fileIndex = fileIndex
      children = node.children
    }
  }
  const sort = (nodes: FileTreeNode[]) => {
    nodes.sort((a, b) => {
      const aIsFile = a.fileIndex !== undefined
      const bIsFile = b.fileIndex !== undefined
      return Number(aIsFile) - Number(bIsFile) || a.name.localeCompare(b.name)
    })
    nodes.forEach((node) => sort(node.children))
  }
  sort(root.children)
  return root.children
}

function PublishedFileTree({ nodes }: { nodes: FileTreeNode[] }) {
  return (
    <ul className="space-y-1">
      {nodes.map((node) => (
        <li key={node.name}>
          {node.fileIndex !== undefined ? (
            <Link
              className="block rounded px-2 py-1 text-sm underline-offset-4 hover:underline"
              href={`#registry-source-${node.fileIndex}`}
            >
              {node.name}
            </Link>
          ) : (
            <details open>
              <summary className="cursor-pointer px-2 py-1 text-sm font-medium">
                {node.name}/
              </summary>
              <div className="ml-3 border-l pl-2">
                <PublishedFileTree nodes={node.children} />
              </div>
            </details>
          )}
          {node.fileIndex !== undefined && node.children.length > 0 && (
            <div className="ml-3 border-l pl-2">
              <PublishedFileTree nodes={node.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

export function PublishedDesignSystemIndexCards({
  items,
}: {
  items: PublishedDesignSystemItem[]
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const category = item.category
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
              href={item.installUrl}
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
        const category = item.category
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
              href={item.installUrl}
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
  const tree = buildFileTree(item.files)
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
        <code>{`pnpm dlx shadcn@latest add ${item.installUrl}`}</code>
      </pre>
      <Link
        className="mt-3 inline-block text-sm underline"
        href={item.installUrl}
      >
        Open registry JSON payload
      </Link>
      <p className="mt-5 text-sm text-muted-foreground">
        Published version {item.version} · {item.type}
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(12rem,0.35fr)_minmax(0,1fr)]">
        <nav
          className="rounded-lg border p-3"
          aria-label="Published source file tree"
        >
          <h2 className="mb-2 text-sm font-semibold">Files</h2>
          <PublishedFileTree nodes={tree} />
        </nav>
        <div className="min-w-0 space-y-4">
          {item.files.map((file, index) => (
            <section
              id={`registry-source-${index}`}
              key={file.path}
              className="scroll-mt-20 overflow-hidden rounded-lg border"
            >
              <h2 className="border-b bg-muted px-4 py-2 font-mono text-xs">
                {file.path}
              </h2>
              <pre className="max-h-[36rem] overflow-auto p-4 text-sm">
                <code>{file.content}</code>
              </pre>
            </section>
          ))}
        </div>
      </div>
    </section>
  )
}
