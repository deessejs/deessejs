import { z } from "zod"

const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  accountId: z.string(),
  createdAt: z.number(),
  creator: z.unknown().optional(),
  link: z.unknown().nullable().optional(),
})

const currentUserCreatorSchema = z
  .object({
    type: z.literal("user"),
    via: z.union([z.null(), z.record(z.string(), z.unknown())]),
    user: z.object({ id: z.string().min(1) }).strict(),
  })
  .strict()

const legacyUserCreatorSchema = z
  .object({
    uid: z.string().min(1),
    email: z.string().nullable().optional(),
    githubLogin: z.string().nullable().optional(),
    gitlabLogin: z.string().nullable().optional(),
    username: z.string().nullable().optional(),
  })
  .strict()

export type VercelEmptyProject = {
  id: string
  name: string
  teamId: string
}

export type VercelProjectDiagnostic = {
  stage: "identity" | "project_lookup" | "project_create" | "reconcile_lookup"
  category: "unconfigured" | "network" | "timeout" | "http" | "invalid_response" | "collision"
  providerStatus?: number
}

export class VercelProjectError extends Error {
  constructor(
    readonly code: "unconfigured" | "unavailable" | "collision",
    readonly diagnostic: VercelProjectDiagnostic
  ) {
    super("Vercel project provisioning failed")
    this.name = "VercelProjectError"
  }
}

function parseProject(value: unknown) {
  return projectSchema.safeParse(value)
}

function creatorUserId(value: unknown): string | undefined {
  const current = currentUserCreatorSchema.safeParse(value)
  if (current.success) return current.data.user.id

  const legacy = legacyUserCreatorSchema.safeParse(value)
  return legacy.success ? legacy.data.uid : undefined
}

function isOwnedEmptyProject(
  project: z.infer<typeof projectSchema> | null,
  input: {
    teamId: string
    name: string
    createRequestedAt: Date
    ownerId: string
  }
): project is z.infer<typeof projectSchema> {
  if (!project) return false
  if (project.accountId !== input.teamId) return false
  if (project.name !== input.name) return false
  if (project.createdAt < input.createRequestedAt.getTime()) return false
  if (creatorUserId(project.creator) !== input.ownerId) return false
  if (project.link != null) return false
  return true
}

/** Small server-only REST adapter. Its inputs are credentials and trusted IDs only. */
export function createVercelProjectAdapter(input: {
  token?: string
  teamId?: string
  fetcher?: typeof fetch
}) {
  const fetcher = input.fetcher ?? fetch
  const configured = Boolean(input.token && input.teamId)

  async function request(
    path: string,
    stage: VercelProjectDiagnostic["stage"],
    init?: RequestInit
  ): Promise<unknown> {
    if (!input.token || !input.teamId) {
      throw new VercelProjectError("unconfigured", { stage, category: "unconfigured" })
    }
    let response: Response
    try {
      response = await fetcher(`https://api.vercel.com${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${input.token}`,
          "Content-Type": "application/json",
          ...init?.headers,
        },
        signal: init?.signal ?? AbortSignal.timeout(10_000),
        cache: "no-store",
      })
    } catch (error) {
      throw new VercelProjectError("unavailable", {
        stage,
        category: error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network",
      })
    }
    if (!response.ok) {
      if (response.status === 404) return null
      const diagnostic: VercelProjectDiagnostic = {
        stage,
        category: response.status === 409 ? "collision" : "http",
        providerStatus: response.status,
      }
      throw new VercelProjectError(response.status === 409 ? "collision" : "unavailable", diagnostic)
    }
    return response.json().catch(() => {
      throw new VercelProjectError("unavailable", { stage, category: "invalid_response" })
    })
  }

  async function find(name: string, stage: "project_lookup" | "reconcile_lookup" = "project_lookup") {
    const raw = await request(`/v9/projects/${encodeURIComponent(name)}?teamId=${encodeURIComponent(input.teamId ?? "")}`, stage)
    if (raw === null) return null
    const parsed = parseProject(raw)
    if (!parsed.success) throw new VercelProjectError("unavailable", { stage, category: "invalid_response" })
    return parsed.data
  }

  async function createEmptyProject(
    name: string,
    createRequestedAt: Date,
    ownerId: string
  ): Promise<VercelEmptyProject> {
    if (!input.token || !input.teamId) {
      throw new VercelProjectError("unconfigured", { stage: "project_create", category: "unconfigured" })
    }
    const raw = await request(`/v11/projects?teamId=${encodeURIComponent(input.teamId)}`, "project_create", {
      method: "POST",
      body: JSON.stringify({ name, framework: null }),
    })
    const parsed = parseProject(raw)
    if (!parsed.success || !isOwnedEmptyProject(parsed.data, {
      teamId: input.teamId,
      name,
      createRequestedAt,
      ownerId,
    })) {
      throw new VercelProjectError("unavailable", { stage: "project_create", category: "invalid_response" })
    }
    return { id: parsed.data.id, name: parsed.data.name, teamId: parsed.data.accountId }
  }

  async function creatorId(): Promise<string> {
    const raw = await request("/v2/user", "identity")
    const parsed = z.object({ user: z.object({ id: z.string() }).optional(), uid: z.string().optional() }).safeParse(raw)
    const userId = parsed.success ? parsed.data.user?.id : undefined
    const legacyId = parsed.success ? parsed.data.uid : undefined
    if (userId !== undefined && legacyId !== undefined && userId !== legacyId) {
      throw new VercelProjectError("unavailable", { stage: "identity", category: "invalid_response" })
    }
    const id = userId ?? legacyId
    if (!id) throw new VercelProjectError("unavailable", { stage: "identity", category: "invalid_response" })
    return id
  }

  return {
    configured,
    async ensureEmptyProject(inputProject: {
      name: string
      createRequestedAt: Date
    }): Promise<VercelEmptyProject> {
      if (!input.token || !input.teamId) {
        throw new VercelProjectError("unconfigured", { stage: "identity", category: "unconfigured" })
      }
      const ownerId = await creatorId()
      let existing = await find(inputProject.name)
      if (existing !== null) {
        if (!isOwnedEmptyProject(existing, {
          teamId: input.teamId,
          name: inputProject.name,
          createRequestedAt: inputProject.createRequestedAt,
          ownerId,
        })) throw new VercelProjectError("collision", { stage: "project_lookup", category: "collision" })
        return { id: existing.id, name: existing.name, teamId: existing.accountId }
      }

      try {
        return await createEmptyProject(
          inputProject.name,
          inputProject.createRequestedAt,
          ownerId
        )
      } catch (error) {
        if (!(error instanceof VercelProjectError) || !["collision", "unavailable"].includes(error.code)) throw error
        // A timeout or duplicate-name response may follow a successful create.
        // Reconcile only an exact, same-team, same-operator project created
        // after this durable operation began and with no repository link.
        existing = await find(inputProject.name, "reconcile_lookup")
        if (!isOwnedEmptyProject(existing, {
          teamId: input.teamId,
          name: inputProject.name,
          createRequestedAt: inputProject.createRequestedAt,
          ownerId,
        })) {
          throw new VercelProjectError("collision", { stage: "reconcile_lookup", category: "collision" })
        }
        return { id: existing.id, name: existing.name, teamId: existing.accountId }
      }
    },
  }
}
