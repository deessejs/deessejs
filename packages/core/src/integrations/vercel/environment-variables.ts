import { z } from "zod"

export type VercelEnvironmentScope = "preview" | "production"
export type VercelEnvironmentVariableType = "secret" | "config"

export type VercelEnvironmentVariable = {
  id: string
  key: string
  target: VercelEnvironmentScope
  type: VercelEnvironmentVariableType | "system"
  updatedAt: number
  branch: string | null
  managedExternally: boolean
  editable: boolean
}

export type VercelEnvironmentDiagnostic = {
  stage: "list" | "create" | "update" | "delete"
  category: "unconfigured" | "network" | "timeout" | "http" | "invalid_response" | "scope_conflict" | "not_found"
  providerStatus?: number
}

export class VercelEnvironmentError extends Error {
  constructor(readonly diagnostic: VercelEnvironmentDiagnostic) {
    super("Vercel environment variable operation failed")
    this.name = "VercelEnvironmentError"
  }
}

const providerEnvironmentSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  type: z.enum(["system", "encrypted", "plain", "sensitive"]),
  target: z.array(z.enum(["production", "preview", "development"])),
  gitBranch: z.string().nullable().optional(),
  customEnvironmentIds: z.array(z.string()).optional(),
  configurationId: z.string().nullable().optional(),
  contentHint: z.unknown().nullable().optional(),
  updatedAt: z.number().optional(),
})

type ProviderEnvironment = z.infer<typeof providerEnvironmentSchema>

function parseEnvironments(raw: unknown): ProviderEnvironment[] {
  const entries = Array.isArray(raw)
    ? raw
    : typeof raw === "object" && raw !== null && "envs" in raw
      ? raw.envs
      : undefined
  const parsed = z.array(providerEnvironmentSchema).safeParse(entries)
  if (!parsed.success) {
    throw new VercelEnvironmentError({ stage: "list", category: "invalid_response" })
  }
  return parsed.data
}

function toPublicVariable(row: ProviderEnvironment, scope: VercelEnvironmentScope): VercelEnvironmentVariable | null {
  if (!row.target.includes(scope)) return null
  const scopeIsolated = isIsolated(row, scope)
  return {
    id: row.id,
    key: row.key,
    target: scope,
    type: row.type === "system" ? "system" : row.type === "plain" || row.type === "encrypted" ? "config" : "secret",
    updatedAt: row.updatedAt ?? 0,
    branch: row.gitBranch ?? null,
    managedExternally: row.contentHint != null || row.configurationId != null || (row.customEnvironmentIds?.length ?? 0) > 0,
    editable: scopeIsolated,
  }
}

function isIsolated(row: ProviderEnvironment, scope: VercelEnvironmentScope): boolean {
  return row.type !== "system" &&
    row.target.length === 1 && row.target[0] === scope &&
    (row.gitBranch == null) &&
    (row.customEnvironmentIds?.length ?? 0) === 0 &&
    row.configurationId == null &&
    row.contentHint == null
}

/** Server-only adapter. Values are sent to Vercel and never returned or retained. */
export function createVercelEnvironmentVariablesAdapter(input: {
  token?: string
  teamId?: string
  fetcher?: typeof fetch
}) {
  const fetcher = input.fetcher ?? fetch
  const configured = Boolean(input.token && input.teamId)

  async function request(
    path: string,
    stage: VercelEnvironmentDiagnostic["stage"],
    init?: RequestInit,
  ): Promise<unknown> {
    if (!input.token || !input.teamId) {
      throw new VercelEnvironmentError({ stage, category: "unconfigured" })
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
      throw new VercelEnvironmentError({
        stage,
        category: error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network",
      })
    }
    if (!response.ok) {
      throw new VercelEnvironmentError({
        stage,
        category: response.status === 404 ? "not_found" : "http",
        providerStatus: response.status,
      })
    }
    if (response.status === 204) return null
    return response.json().catch(() => {
      throw new VercelEnvironmentError({ stage, category: "invalid_response" })
    })
  }

  function projectPath(projectId: string): string {
    return `/v10/projects/${encodeURIComponent(projectId)}/env?teamId=${encodeURIComponent(input.teamId ?? "")}`
  }

  async function rows(projectId: string): Promise<ProviderEnvironment[]> {
    return parseEnvironments(await request(projectPath(projectId), "list"))
  }

  function selectedRow(
    allRows: ProviderEnvironment[],
    id: string,
    scope: VercelEnvironmentScope,
    stage: "update" | "delete",
  ): ProviderEnvironment {
    const row = allRows.find((candidate) => candidate.id === id)
    if (!row) throw new VercelEnvironmentError({ stage, category: "not_found" })
    if (!isIsolated(row, scope)) {
      throw new VercelEnvironmentError({ stage, category: "scope_conflict" })
    }
    return row
  }

  return {
    configured,
    async list(projectId: string, scope: VercelEnvironmentScope) {
      return (await rows(projectId))
        .map((row) => toPublicVariable(row, scope))
        .filter((row): row is VercelEnvironmentVariable => row !== null && row.target === scope)
    },
    async create(inputValue: {
      projectId: string
      scope: VercelEnvironmentScope
      key: string
      value: string
      type: VercelEnvironmentVariableType
    }): Promise<void> {
      const allRows = await rows(inputValue.projectId)
      const sameKey = allRows.filter((row) => row.key === inputValue.key)
      if (sameKey.some((row) => row.target.includes(inputValue.scope))) {
        throw new VercelEnvironmentError({ stage: "create", category: "scope_conflict" })
      }
      if (inputValue.key.toUpperCase().startsWith("NEXT_PUBLIC_") && inputValue.type === "secret") {
        throw new VercelEnvironmentError({ stage: "create", category: "scope_conflict" })
      }
      await request(projectPath(inputValue.projectId), "create", {
        method: "POST",
        body: JSON.stringify({
          key: inputValue.key,
          value: inputValue.value,
          type: inputValue.type === "secret" ? "sensitive" : "encrypted",
          visibility: inputValue.type,
          target: [inputValue.scope],
        }),
      })
    },
    async replace(inputValue: {
      projectId: string
      id: string
      scope: VercelEnvironmentScope
      value: string
    }): Promise<void> {
      const row = selectedRow(await rows(inputValue.projectId), inputValue.id, inputValue.scope, "update")
      const type = row.type === "plain" || row.type === "encrypted" ? "config" : "secret"
      await request(
        `/v9/projects/${encodeURIComponent(inputValue.projectId)}/env/${encodeURIComponent(row.id)}?teamId=${encodeURIComponent(input.teamId ?? "")}`,
        "update",
        {
          method: "PATCH",
          body: JSON.stringify({
            value: inputValue.value,
            target: [inputValue.scope],
            type: type === "secret" ? "sensitive" : "encrypted",
            visibility: type,
          }),
        },
      )
    },
    async remove(inputValue: {
      projectId: string
      id: string
      scope: VercelEnvironmentScope
    }): Promise<void> {
      const row = selectedRow(await rows(inputValue.projectId), inputValue.id, inputValue.scope, "delete")
      await request(
        `/v9/projects/${encodeURIComponent(inputValue.projectId)}/env/${encodeURIComponent(row.id)}?teamId=${encodeURIComponent(input.teamId ?? "")}`,
        "delete",
        { method: "DELETE" },
      )
    },
  }
}
