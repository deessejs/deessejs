import pc from "picocolors"

export function formatRelease(release: {
  slug: string
  version: string
  kind: string
  ownerType: string
  hasPreview: boolean
}): string {
  return `${pc.bold(release.slug)} ${release.version} ${pc.dim(`${release.kind} · ${release.ownerType}`)}${release.hasPreview ? " · preview" : ""}`
}
