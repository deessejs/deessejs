import { success } from "../../output/lifecycle.js"
import pc from "picocolors"
import { createAuthenticatedORPCClient, orpc } from "../../api/client.js"
import { readAuth } from "../../lib/auth/store/store.js"

export function formatRelease(release: {
  slug: string
  version: string
  kind: string
  ownerType: string
  hasPreview: boolean
}): string {
  return `${pc.bold(release.slug)} ${release.version} ${pc.dim(`${release.kind} · ${release.ownerType}`)}${release.hasPreview ? " · preview" : ""}`
}

export async function executeTemplateReleases(
  _: unknown,
  slug: string | undefined,
  options: { organization?: string }
) {
  const auth = options.organization ? readAuth() : undefined
  if (options.organization && !auth)
    throw new Error(
      "Sign in with deessejs auth login to list organization releases."
    )
  const client = auth ? createAuthenticatedORPCClient(auth.access_token) : orpc
  const input = options.organization
    ? { organizationSlug: options.organization }
    : {}
  const { releases } = await client.managedReleases.list(input)
  const filtered = slug
    ? releases.filter((release) => release.slug === slug)
    : releases
  return success({ releases: filtered })
}
