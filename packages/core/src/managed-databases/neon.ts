import { CoreInternalError } from "../errors/index.js"
import { randomBytes } from "node:crypto"
import postgres from "postgres"
import { serverEnv } from "@workspace/env/server"

const API = "https://console.neon.tech/api/v2"

export class NeonApiError extends Error {
  constructor(readonly status: number) {
    super(`Neon request failed (${status})`)
    this.name = "NeonApiError"
  }
}

async function neon(
  path: string,
  init?: RequestInit
): Promise<Record<string, unknown>> {
  const token = serverEnv.NEON_API_KEY
  if (!token) throw new CoreInternalError("Neon provisioning is not configured")
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  })
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new NeonApiError(response.status)
  if (!payload) return {}
  if (typeof payload !== "object")
    throw new CoreInternalError("Neon returned an invalid response")
  return payload as Record<string, unknown>
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {}
}

function firstObject(value: unknown): Record<string, unknown> {
  return Array.isArray(value) ? object(value[0]) : {}
}

function quoteIdentifier(value: string): string {
  return `"${value.replaceAll('"', '""')}"`
}

function quoteLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}

export type ProvisionedNeonDatabase = {
  projectId: string
  branchId: string
  databaseName: string
  appRole: string
  appUri: string
  appDirectUri: string
  viewerRole: string
  viewerUri: string
  ownerUri: string
}

export type ExistingNeonDatabase = {
  projectId: string
  branchId: string
  databaseName: string
  ownerUri: string
  operationId?: string
}

export async function grantMigrationPrivileges(
  ownerUri: string,
  databaseName: string,
  appRole: string
): Promise<void> {
  const owner = postgres(ownerUri, {
    prepare: false,
    max: 1,
    connect_timeout: 15,
  })
  try {
    await owner.unsafe(
      `GRANT CREATE ON DATABASE ${quoteIdentifier(databaseName)} TO ${quoteIdentifier(appRole)}`
    )
    await owner.unsafe(
      `GRANT USAGE, CREATE ON SCHEMA public TO ${quoteIdentifier(appRole)}`
    )
  } finally {
    await owner.end({ timeout: 5 })
  }
}

export async function provisionNeonDatabase(input: {
  name: string
  regionId: string
  resourceId: string
  allowCreate?: boolean
  existing?: ExistingNeonDatabase
  onProjectCreated: (project: {
    projectId: string
    branchId: string
    databaseName: string
    ownerUri?: string
    operationId?: string
  }) => Promise<void>
}): Promise<ProvisionedNeonDatabase> {
  const marker = `ds-${input.resourceId.replaceAll("-", "").slice(0, 20)}`
  let target =
    input.existing ??
    (await findNeonTarget(marker, input.onProjectCreated)) ??
    (input.allowCreate ? await createNeonTarget({ ...input, marker }) : null)
  if (!target) {
    throw new CoreInternalError("The existing Neon project could not be reconciled safely")
  }
  const recordedBranchId = target.branchId
  target = await resolveBranchId(target)
  if (target.branchId !== recordedBranchId) {
    await input.onProjectCreated({
      projectId: target.projectId,
      branchId: target.branchId,
      databaseName: target.databaseName,
      ...(target.ownerUri ? { ownerUri: target.ownerUri } : {}),
      ...(target.operationId ? { operationId: target.operationId } : {}),
    })
  }
  const { projectId, branchId, databaseName } = target
  const providerOperationId = target.operationId
  if (providerOperationId) {
    await waitForNeonOperation(projectId, providerOperationId)
  }
  const createdUri = target.ownerUri || (await retrieveOwnerUri(target))
  if (!target.ownerUri && createdUri) {
    await input.onProjectCreated({ ...target, ownerUri: createdUri })
  }
  if (!projectId || !branchId || !databaseName || !createdUri) {
    throw new CoreInternalError(
      "Neon project was created but its connection details are incomplete"
    )
  }

  const appRole = `ds_app_${input.resourceId.replaceAll("-", "").slice(0, 16)}`
  const viewerRole = `ds_view_${input.resourceId.replaceAll("-", "").slice(0, 16)}`
  const appPassword = randomBytes(32).toString("base64url")
  const viewerPassword = randomBytes(32).toString("base64url")
  const owner = postgres(createdUri, {
    prepare: false,
    max: 1,
    connect_timeout: 15,
  })
  try {
    const appIdentifier = quoteIdentifier(appRole)
    const viewerIdentifier = quoteIdentifier(viewerRole)
    await ensureLoginRole(owner, appRole, appPassword)
    await ensureLoginRole(owner, viewerRole, viewerPassword)
    await owner.unsafe(
      `GRANT CREATE ON DATABASE ${quoteIdentifier(databaseName)} TO ${appIdentifier}`
    )
    await owner.unsafe("REVOKE CREATE ON SCHEMA public FROM PUBLIC")
    await owner.unsafe(
      `GRANT CONNECT, TEMP ON DATABASE ${quoteIdentifier(databaseName)} TO ${appIdentifier}`
    )
    await owner.unsafe(
      `GRANT USAGE, CREATE ON SCHEMA public TO ${appIdentifier}`
    )
    await owner.unsafe(
      `GRANT CONNECT ON DATABASE ${quoteIdentifier(databaseName)} TO ${viewerIdentifier}`
    )
    await owner.unsafe(`GRANT USAGE ON SCHEMA public TO ${viewerIdentifier}`)
    await owner.unsafe(
      `REVOKE CREATE ON SCHEMA public FROM ${viewerIdentifier}`
    )
    await owner.unsafe(
      `GRANT SELECT ON ALL TABLES IN SCHEMA public TO ${viewerIdentifier}`
    )
    const appUri = await retrieveRoleUri(
      { ...target, projectId, branchId, databaseName },
      appRole,
      true
    )
    const app = new URL(appUri)
    app.username = appRole
    app.password = appPassword
    const appDirectUri = await retrieveRoleUri(
      { ...target, projectId, branchId, databaseName },
      appRole,
      false
    )
    const direct = new URL(appDirectUri)
    direct.username = appRole
    direct.password = appPassword
    const appSql = postgres(app.toString(), {
      prepare: false,
      max: 1,
      connect_timeout: 15,
    })
    try {
      await appSql.unsafe(
        `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO ${viewerIdentifier}`
      )
    } finally {
      await appSql.end({ timeout: 5 })
    }
    const viewerUri = await retrieveRoleUri(
      { ...target, projectId, branchId, databaseName },
      viewerRole,
      true
    )
    const viewer = new URL(viewerUri)
    viewer.username = viewerRole
    viewer.password = viewerPassword
    return {
      projectId,
      branchId,
      databaseName,
      appRole,
      appUri: app.toString(),
      appDirectUri: direct.toString(),
      viewerRole,
      viewerUri: viewer.toString(),
      ownerUri: createdUri,
    }
  } finally {
    await owner.end({ timeout: 5 })
  }
}

async function createNeonTarget(input: {
  name: string
  regionId: string
  marker: string
  onProjectCreated: (project: {
    projectId: string
    branchId: string
    databaseName: string
    ownerUri?: string
    operationId?: string
  }) => Promise<void>
}): Promise<ExistingNeonDatabase> {
  const created = await neon("/projects", {
    method: "POST",
    body: JSON.stringify({
      project: {
        name: `${input.marker}-${input.name}`.slice(0, 60),
        region_id: input.regionId,
        pg_version: 17,
      },
    }),
  })
  const project = object(created.project)
  const branch = object(created.branch)
  const database = firstObject(created.databases)
  const target = {
    projectId: String(project.id ?? ""),
    branchId: String(branch.id ?? project.default_branch_id ?? ""),
    databaseName: String(database.name ?? "neondb"),
    ownerUri: String(firstObject(created.connection_uris).connection_uri ?? ""),
    operationId: String(firstObject(created.operations).id ?? ""),
  }
  if (target.projectId) {
    await input.onProjectCreated({
      projectId: target.projectId,
      branchId: target.branchId,
      databaseName: target.databaseName,
      ...(target.ownerUri ? { ownerUri: target.ownerUri } : {}),
      ...(target.operationId ? { operationId: target.operationId } : {}),
    })
  }
  return target
}

async function findNeonTarget(
  marker: string,
  onProjectCreated: (project: {
    projectId: string
    branchId: string
    databaseName: string
    ownerUri?: string
    operationId?: string
  }) => Promise<void>
): Promise<ExistingNeonDatabase | null> {
  const listing = await neon(
    `/projects?search=${encodeURIComponent(marker)}&limit=400`
  )
  const matches = Array.isArray(listing.projects)
    ? listing.projects
        .map(object)
        .filter((project) =>
          String(project.name ?? "").startsWith(`${marker}-`)
        )
    : []
  if (matches.length > 1) {
    throw new CoreInternalError("Multiple Neon projects match this database resource")
  }
  const [match] = matches
  if (!match) return null
  const projectId = String(match.id ?? "")
  if (!projectId) return null
  const details = object((await neon(`/projects/${projectId}`)).project)
  const branchId = String(details.default_branch_id ?? "")
  const target = {
    projectId,
    branchId,
    databaseName: "neondb",
    ownerUri: "",
  }
  await onProjectCreated(target)
  return target
}

async function retrieveOwnerUri(target: ExistingNeonDatabase) {
  return retrieveRoleUri(target, `${target.databaseName}_owner`)
}

async function retrieveRoleUri(
  target: Pick<ExistingNeonDatabase, "projectId" | "branchId" | "databaseName">,
  roleName: string,
  pooled = true
) {
  const params = new URLSearchParams({
    database_name: target.databaseName,
    branch_id: target.branchId,
    role_name: roleName,
    pooled: String(pooled),
  })
  const connection = await neon(
    `/projects/${target.projectId}/connection_uri?${params}`
  )
  return String(connection.uri ?? "")
}

export async function retrieveDirectNeonUri(input: {
  projectId: string
  branchId: string
  databaseName: string
  roleName: string
  pooledUri: string
}): Promise<string> {
  const uri = await retrieveRoleUri(input, input.roleName, false)
  const direct = new URL(uri)
  const pooled = new URL(input.pooledUri)
  direct.username = pooled.username
  direct.password = pooled.password
  return direct.toString()
}

async function resolveBranchId(target: ExistingNeonDatabase) {
  if (target.branchId.startsWith("br-")) return target
  const details = object((await neon(`/projects/${target.projectId}`)).project)
  const branchId = String(details.default_branch_id ?? "")
  if (!branchId) {
    throw new CoreInternalError("The default Neon branch could not be resolved")
  }
  return { ...target, branchId }
}

async function waitForNeonOperation(projectId: string, operationId: string) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const result = await neon(
      `/projects/${projectId}/operations/${operationId}`
    )
    const status = String(object(result.operation).status ?? "").toLowerCase()
    if (["finished", "completed", "succeeded", "success"].includes(status)) {
      return
    }
    if (["failed", "cancelled", "canceled"].includes(status)) {
      throw new CoreInternalError("Neon project creation failed")
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000))
  }
  throw new CoreInternalError("Neon project creation is still in progress")
}

async function ensureLoginRole(
  sql: ReturnType<typeof postgres>,
  roleName: string,
  password: string
) {
  const identifier = quoteIdentifier(roleName)
  const passwordLiteral = quoteLiteral(password)
  await sql.unsafe(`DO $role_setup$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = ${quoteLiteral(roleName)}) THEN
      EXECUTE ${quoteLiteral(`ALTER ROLE ${identifier} WITH LOGIN PASSWORD ${passwordLiteral} INHERIT NOCREATEDB NOCREATEROLE NOSUPERUSER NOREPLICATION NOBYPASSRLS`)};
    ELSE
      EXECUTE ${quoteLiteral(`CREATE ROLE ${identifier} WITH LOGIN PASSWORD ${passwordLiteral} INHERIT NOCREATEDB NOCREATEROLE NOSUPERUSER NOREPLICATION NOBYPASSRLS`)};
    END IF;
  END $role_setup$`)
}

export async function deleteNeonProject(projectId: string) {
  await neon(`/projects/${projectId}`, { method: "DELETE" })
}

export async function neonProjectExists(projectId: string) {
  const token = serverEnv.NEON_API_KEY
  if (!token) throw new CoreInternalError("Neon provisioning is not configured")
  const response = await fetch(`${API}/projects/${projectId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  })
  if (response.status === 404) return false
  if (!response.ok) throw new CoreInternalError(`Neon request failed (${response.status})`)
  return true
}

export async function recoverNeonProject(projectId: string) {
  const project = await neon(`/projects/${encodeURIComponent(projectId)}/recover`, {
    method: "POST",
  })
  const recoveredProject = object(project.project)
  const branches = project.branches
  if (recoveredProject.id !== projectId || !Array.isArray(branches)) {
    throw new CoreInternalError("Neon recovery response did not match the stored project")
  }
  return branches.map((branch) => object(branch).id).filter((id): id is string => typeof id === "string")
}

export async function listNeonBranchIds(projectId: string, branchId: string) {
  const response = await neon(
    `/projects/${encodeURIComponent(projectId)}/branches?search=${encodeURIComponent(branchId)}&limit=10`
  )
  if (!Array.isArray(response.branches))
    throw new CoreInternalError("Neon returned an invalid branch list")
  return response.branches
    .map((branch) => object(branch).id)
    .filter((id): id is string => typeof id === "string")
}

export async function listDatabaseSchemas(uri: string) {
  const sql = postgres(uri, { prepare: false, max: 1, connect_timeout: 10 })
  try {
    return await sql<
      { schemaName: string }[]
    >`select schema_name as "schemaName" from information_schema.schemata where schema_name not in ('pg_catalog', 'information_schema') order by schema_name`
  } finally {
    await sql.end({ timeout: 5 })
  }
}

export async function listDatabaseTables(uri: string, schemaName: string) {
  const sql = postgres(uri, { prepare: false, max: 1, connect_timeout: 10 })
  try {
    return await sql<{ tableName: string; tableType: string }[]>`
      select table_name as "tableName", table_type as "tableType"
      from information_schema.tables where table_schema = ${schemaName}
      order by table_name limit 200`
  } finally {
    await sql.end({ timeout: 5 })
  }
}

export async function selectDatabaseRows(
  uri: string,
  schemaName: string,
  tableName: string,
  page = 0,
  pageSize = 50
) {
  if (!Number.isInteger(page) || page < 0 || page > 100_000) {
    throw new CoreInternalError("Invalid table page")
  }
  if (![25, 50, 100].includes(pageSize)) {
    throw new CoreInternalError("Invalid table page size")
  }
  const sql = postgres(uri, { prepare: false, max: 1, connect_timeout: 10 })
  try {
    const cols = await sql<{ columnName: string; dataType: string }[]>`
      select column_name as "columnName", data_type as "dataType" from information_schema.columns
      where table_schema = ${schemaName} and table_name = ${tableName}
      order by ordinal_position`
    if (!cols.length) throw new CoreInternalError("Table not found")
    const names = cols
      .map((column) => quoteIdentifier(column.columnName))
      .join(", ")
    const primaryKey = await sql<{ columnName: string }[]>`
      select a.attname as "columnName"
      from pg_index i
      join pg_class t on t.oid = i.indrelid
      join pg_namespace n on n.oid = t.relnamespace
      join unnest(i.indkey) with ordinality as k(attnum, ord) on true
      join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum
      where i.indisprimary and n.nspname = ${schemaName} and t.relname = ${tableName}
      order by k.ord`
    await sql`set statement_timeout = '5000ms'`
    const tableIdentifier = `${quoteIdentifier(schemaName)}.${quoteIdentifier(tableName)}`
    const primaryKeyOrder = primaryKey
      .map(({ columnName }) => quoteIdentifier(columnName))
      .join(", ")
    const windowOrder = primaryKeyOrder ? `order by ${primaryKeyOrder}` : ""
    const rowNumberWindow = primaryKeyOrder ? `order by ${primaryKeyOrder}` : ""
    const internalNames = internalViewerColumnNames(
      cols.map(({ columnName }) => columnName)
    )
    const internal = (name: keyof typeof internalNames) =>
      quoteIdentifier(internalNames[name])
    const safeColumns = cols
      .map(({ columnName }) => {
        const identifier = quoteIdentifier(columnName)
        return `case when ${internal("rowNumber")} <= $3 and ${internal("pageBytes")} <= $4 then ${identifier} else null end as ${identifier}`
      })
      .join(", ")
    const byteaResponseAdjustment = cols
      .filter(({ dataType }) => dataType === "bytea")
      .map(
        ({ columnName }) =>
          `(coalesce(octet_length(viewer_row.${quoteIdentifier(columnName)}), 0)::bigint * 2 + 32)`
      )
      .join(" + ")
    const rowResponseBytes = [
      "octet_length(row_to_json(viewer_row)::text)::bigint",
      byteaResponseAdjustment,
    ]
      .filter(Boolean)
      .join(" + ")
    const rawRows = await sql.unsafe(
      `with viewer_window as materialized (
        select ${names} from ${tableIdentifier} ${windowOrder}
        limit $1 offset $2
      ), viewer_page as materialized (
        select ${rowResponseBytes} as ${internal("rowBytes")},
          row_number() over (${rowNumberWindow}) as ${internal("rowNumber")},
          viewer_row.*
        from viewer_window as viewer_row
      ), sized_page as materialized (
        select viewer_page.*,
          sum(${internal("rowBytes")}) over (
            order by ${internal("rowNumber")} rows unbounded preceding
          ) + ${internal("rowNumber")} + 1 as ${internal("pageBytes")}
        from viewer_page
      )
      select ${safeColumns},
        ${internal("rowNumber")} as ${internal("resultRowNumber")},
        (${internal("rowNumber")} <= $3 and ${internal("pageBytes")} > $4) as ${internal("overflow")}
      from sized_page order by ${internal("rowNumber")}`,
      [pageSize + 1, page * pageSize, pageSize, 1_000_000]
    )
    if (rawRows.some((row) => row[internalNames.overflow] === true)) {
      throw new CoreInternalError("Table response is too large")
    }
    const hasMore = rawRows.some(
      (row) => Number(row[internalNames.resultRowNumber]) > pageSize
    )
    const rows = rawRows
      .filter((row) => Number(row[internalNames.resultRowNumber]) <= pageSize)
      .map((row) =>
        Object.fromEntries(
          cols.map(({ columnName }) => [columnName, row[columnName]])
        )
      )
    const serialized = JSON.stringify(rows, (_key, value: unknown) =>
      typeof value === "bigint" ? value.toString() : value
    )
    if (Buffer.byteLength(serialized, "utf8") > 1_000_000)
      throw new CoreInternalError("Table response is too large")
    return {
      columns: cols.map(({ columnName, dataType }) => ({
        name: columnName,
        type: dataType,
      })),
      rows: JSON.parse(serialized) as unknown[],
      page,
      pageSize,
      hasMore,
      stableOrdering: primaryKey.length > 0,
    }
  } finally {
    await sql.end({ timeout: 5 })
  }
}

function internalViewerColumnNames(columnNames: string[]) {
  const keys = [
    "rowBytes",
    "rowNumber",
    "pageBytes",
    "resultRowNumber",
    "overflow",
  ] as const
  let suffix = 0
  while (
    keys.some((key) => columnNames.includes(`__ds_viewer_${suffix}_${key}`))
  ) {
    suffix += 1
  }
  return Object.fromEntries(
    keys.map((key) => [key, `__ds_viewer_${suffix}_${key}`])
  ) as Record<(typeof keys)[number], string>
}
