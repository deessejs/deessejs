import Link from "next/link"

import { STACK_PROVIDERS } from "@/lib/seo/stack"

export function Technology() {
  return (
    <section
      className="border-b border-border p-6 lg:p-10"
      aria-labelledby="enterprise-technology-title"
    >
      <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
        Technology
      </p>
      <h2
        id="enterprise-technology-title"
        className="mt-2 text-heading-32 tracking-tight lg:text-heading-40"
      >
        Built around the tools we ship with.
      </h2>
      <p className="mt-3 max-w-3xl text-copy-16 leading-7 text-muted-foreground">
        These are the current providers and the roles they play in the DeesseJS
        stack. The list comes from the same source as our public stack page. We
        can work with your existing platform where the project calls for it.
      </p>
      <ul className="mt-6 flex flex-wrap gap-2">
        {STACK_PROVIDERS.map((provider) => (
          <li key={provider.slug}>
            <Link
              href={provider.homepage}
              rel="noopener noreferrer"
              target="_blank"
              className="inline-flex rounded-md border border-border px-3 py-2 text-copy-13 hover:bg-accent"
            >
              {provider.name}{" "}
              <span className="text-muted-foreground">· {provider.role}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/stack"
        className="mt-4 inline-flex text-copy-13 underline underline-offset-4"
      >
        See the full platform stack
      </Link>
    </section>
  )
}
