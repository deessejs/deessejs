import { z } from "zod"

const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  accountId: z.string(),
  createdAt: z.number(),
  creator: z.object({ uid: z.string() }).optional(),
  gitRepository: z.unknown().nullable().optional(),
})

export type VercelEmptyProject = {
  id: string
  name: string
  teamId: string
}

export class VercelProjectError extends Error {
  constructor(readonly code: "unconfigured" | "unavailable" | "collision") {
    super("Vercel project provisioning failed")
    this.name = "VercelProjectError"
  }
}

function parseProject(value: unknown) {
  return projectSchema.safeParse(value)
}

/** Small server-only REST adapter. Its inputs are credentials and trusted IDs only. */
export function createVercelProjectAdapter(input: {
  token?: string
  teamId?: string
  fetcher?: typeof fetch
}) {
  const fetcher = input.fetcher ?? fetch
  const configured = Boolean(input.token && input.teamId)

  async function request(path: string, init?: RequestInit): Promise<unknown> {
    if (!input.token || !input.teamId) throw new VercelProjectError("unconfigured")
    let response: Response
    try {
      response = await fetcher(`https://api.vercel.com${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${input.token}`,
          "Content-Type": "application/json",
          ...init?.headers,
        },
        cache: "no-store",
      })
    } catch {
      throw new VercelProjectError("unavailable")
    }
    if (!response.ok) {
      if (response.status === 404) return null
      throw new VercelProjectError(response.status === 409 ? "collision" : "unavailable")
    }
    return response.json().catch(() => {
      throw new VercelProjectError("unavailable")
    })
  }

  async function find(name: string) {
    const raw = await request(`/v9/projects/${encodeURIComponent(name)}?teamId=${encodeURIComponent(input.teamId ?? "")}`)
    if (raw === null) return null
    const parsed = parseProject(raw)
    if (!parsed.success) throw new VercelProjectError("unavailable")
    return parsed.data
  }

  async function createEmptyProject(name: string): Promise<VercelEmptyProject> {
    if (!input.token || !input.teamId) throw new VercelProjectError("unconfigured")
    const raw = await request(`/v11/projects?teamId=${encodeURIComponent(input.teamId)}`, {
      method: "POST",
      body: JSON.stringify({ name, framework: null }),
    })
    const parsed = parseProject(raw)
    if (!parsed.success || parsed.data.accountId !== input.teamId || parsed.data.gitRepository != null) {
      throw new VercelProjectError("unavailable")
    }
    return { id: parsed.data.id, name: parsed.data.name, teamId: parsed.data.accountId }
  }

  async function creatorId(): Promise<string> {
    const raw = await request("/v2/user")
    const parsed = z.object({ user: z.object({ id: z.string() }).optional(), uid: z.string().optional() }).safeParse(raw)
    const id = parsed.success ? parsed.data.user?.id ?? parsed.data.uid : undefined
    if (!id) throw new VercelProjectError("unavailable")
    return id
  }

  return {
    configured,
    async ensureEmptyProject(inputProject: {
      name: string
      createRequestedAt: Date
    }): Promise<VercelEmptyProject> {
      if (!input.token || !input.teamId) throw new VercelProjectError("unconfigured")
      const ownerId = await creatorId()
      let existing = await find(inputProject.name)
      if (existing) {
        const owned = existing.accountId === input.teamId &&
          existing.name === inputProject.name &&
          existing.createdAt >= inputProject.createRequestedAt.getTime() &&
          existing.creator?.uid === ownerId &&
          existing.gitRepository === null
        if (!owned) throw new VercelProjectError("collision")
        return { id: existing.id, name: existing.name, teamId: existing.accountId }
      }

      try {
        return await createEmptyProject(inputProject.name)
      } catch (error) {
        if (!(error instanceof VercelProjectError) || !["collision", "unavailable"].includes(error.code)) throw error
        // A timeout or duplicate-name response may follow a successful create.
        // Reconcile only an exact, same-team, same-operator project created
        // after this durable operation began and with no Git source attached.
        existing = await find(inputProject.name)
        if (!existing || existing.accountId !== input.teamId ||
          existing.name !== inputProject.name ||
          existing.createdAt < inputProject.createRequestedAt.getTime() ||
          existing.creator?.uid !== ownerId ||
          existing.gitRepository !== null) {
          throw new VercelProjectError("collision")
        }
        return { id: existing.id, name: existing.name, teamId: existing.accountId }
      }
    },
  }
}
