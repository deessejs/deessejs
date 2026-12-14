"use client"

import { useMemo, useSyncExternalStore } from "react"
import {
  createStaticPreviewDocument,
  renderStaticPreviewMarkup,
  STATIC_PREVIEW_SANDBOX,
} from "@/components/admin/design-system/static-preview-render"
import { getButtonPreviewProvenance, type ButtonPreviewProfile } from "@/components/admin/design-system/button-preview-adapters"

const subscribeToMount = () => () => {}
const getClientMount = () => true
const getServerMount = () => false
const EMPTY_REGISTRY_DEPENDENCIES: string[] = []

function trustedStylesheet(): string {
  const rules: string[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) {
        const css = rule.cssText
        if (/^@import|^@font-face/i.test(css) || /url\s*\(/i.test(css)) continue
        rules.push(css)
      }
    } catch {
      // A stylesheet that is not readable from this document is omitted.
    }
  }
  return rules.join("\n")
}

export function DesignSystemStaticPreview({
  source,
  label,
  revisionLabel,
  compact = false,
  profile = "radix",
  registryDependencies = EMPTY_REGISTRY_DEPENDENCIES,
}: {
  source: string
  label: string
  revisionLabel?: string
  compact?: boolean
  profile?: ButtonPreviewProfile
  registryDependencies?: string[]
}) {
  const mounted = useSyncExternalStore(subscribeToMount, getClientMount, getServerMount)
  const result = useMemo(() => {
    if (!mounted) return { markup: null, error: null }
    try {
      const markup = renderStaticPreviewMarkup(source, profile, registryDependencies)
      const css = trustedStylesheet()
      return { markup: createStaticPreviewDocument(markup, css, compact), error: null }
    } catch (error) {
      return { markup: null, error: error instanceof Error ? error.message : "The visual preview is unavailable." }
    }
  }, [source, compact, mounted, profile, registryDependencies])

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border bg-background" aria-label={label}>
      <header className="flex items-center justify-between border-b px-3 py-2 text-xs text-muted-foreground">
        <span>{label} using {getButtonPreviewProvenance(profile)}</span>
        {revisionLabel && <span>{revisionLabel}</span>}
      </header>
      {!mounted ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">Preparing visual preview…</p>
      ) : result.markup ? (
        <iframe
          key={`${source}:${revisionLabel ?? "unsaved"}`}
          title={label}
          sandbox={STATIC_PREVIEW_SANDBOX}
          referrerPolicy="no-referrer"
          srcDoc={result.markup}
          className={compact ? "h-36 w-full bg-white" : "h-72 w-full bg-white"}
        />
      ) : (
        <p role="status" className="p-4 text-sm text-muted-foreground">Visual preview unavailable: {result.error}</p>
      )}
    </section>
  )
}
