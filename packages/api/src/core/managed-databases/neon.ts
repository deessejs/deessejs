import { randomBytes } from "node:crypto"
import postgres from "postgres"
import { serverEnv } from "@workspace/env/server"

const API = "https://console.neon.tech/api/v2"

async function neon(
  path: string,
  init?: RequestInit
): Promise<Record<string, unknown>> {
  const token = serverEnv.NEON_API_KEY
  if (!token) throw new Error("Neon provisioning is not configured")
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
  if (!response.ok) throw new Error(`Neon request failed (${response.status})`)
  if (!payload || typeof payload !== "object")
    throw new Error("Neon returned an invalid response")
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
  viewerRole: string
  viewerUri: string
  ownerUri: string
}

export async function provisionNeonDatabase(input: {
  name: string
  regionId: string
  resourceId: string
  onProjectCreated: (project: {
    projectId: string
    branchId: string
    databaseName: string
    operationId?: string
  }) => Promise<void>
}): Promise<ProvisionedNeonDatabase> {
  const created = await neon("/projects", {
    method: "POST",
    body: JSON.stringify({
      project: {
        name: `ds-${input.name}`.slice(0, 60),
        region_id: input.regionId,
        pg_version: 17,
      },
    }),
  })
  const project = object(created.project)
  const branch = object(created.branch)
  const projectId = String(project.id ?? "")
  const branchId = String(branch.id ?? project.default_branch_id ?? "")
  const database = firstObject(created.databases)
  const role = firstObject(created.roles)
  const databaseName = String(database.name ?? "neondb")
  const providerOperationId = String(firstObject(created.operations).id ?? "")
  const ownerRole = String(role.name ?? database.owner_name ?? "")
  const createdUri = String(
    firstObject(created.connection_uris).connection_uri ?? ""
  )
  if (!projectId || !branchId || !ownerRole || !createdUri) {
    throw new Error(
      "Neon project was created but its connection details are incomplete"
    )
  }
  await input.onProjectCreated({
    projectId,
    branchId,
    databaseName,
    ...(providerOperationId ? { operationId: providerOperationId } : {}),
  })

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
    const appLiteral = quoteLiteral(appRole)
    const viewerLiteral = quoteLiteral(viewerRole)
    await owner.unsafe(
      `CREATE ROLE ${appIdentifier} LOGIN PASSWORD ${quoteLiteral(appPassword)} NOINHERIT NOCREATEDB NOCREATEROLE NOSUPERUSER NOREPLICATION NOBYPASSRLS`
    )
    await owner.unsafe(
      `CREATE ROLE ${viewerIdentifier} LOGIN PASSWORD ${quoteLiteral(viewerPassword)} NOINHERIT NOCREATEDB NOCREATEROLE NOSUPERUSER NOREPLICATION NOBYPASSRLS`
    )
    await owner.unsafe(
      `GRANT CONNECT, CREATE, TEMP ON DATABASE ${quoteIdentifier(databaseName)} TO ${appIdentifier}`
    )
    await owner.unsafe(`ALTER SCHEMA public OWNER TO ${appIdentifier}`)
    await owner.unsafe(
      `REVOKE CREATE ON DATABASE ${quoteIdentifier(databaseName)} FROM ${appIdentifier}`
    )
    await owner.unsafe(
      `GRANT CONNECT ON DATABASE ${quoteIdentifier(databaseName)} TO ${viewerIdentifier}`
    )
    await owner.unsafe(`GRANT USAGE ON SCHEMA public TO ${viewerIdentifier}`)
    await owner.unsafe(
      `GRANT SELECT ON ALL TABLES IN SCHEMA public TO ${viewerIdentifier}`
    )
    await owner.unsafe(
      `ALTER DEFAULT PRIVILEGES FOR ROLE ${appIdentifier} IN SCHEMA public GRANT SELECT ON TABLES TO ${viewerIdentifier}`
    )
    const app = new URL(createdUri)
    app.username = appRole
    app.password = appPassword
    app.hostname = `${app.hostname.split(".")[0]}-pooler.${app.hostname.split(".").slice(1).join(".")}`
    const viewer = new URL(createdUri)
    viewer.username = viewerRole
    viewer.password = viewerPassword
    viewer.hostname = `${viewer.hostname.split(".")[0]}-pooler.${viewer.hostname.split(".").slice(1).join(".")}`
    return {
      projectId,
      branchId,
      databaseName,
      appRole,
      appUri: app.toString(),
      viewerRole,
      viewerUri: viewer.toString(),
      ownerUri: createdUri,
    }
  } finally {
    await owner.end({ timeout: 5 })
  }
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
  tableName: string
) {
  const sql = postgres(uri, { prepare: false, max: 1, connect_timeout: 10 })
  try {
    const cols = await sql<{ columnName: string }[]>`
      select column_name as "columnName" from information_schema.columns
      where table_schema = ${schemaName} and table_name = ${tableName}
      order by ordinal_position`
    if (!cols.length) throw new Error("Table not found")
    const names = cols
      .map((column) => quoteIdentifier(column.columnName))
      .join(", ")
    await sql`set statement_timeout = '5000ms'`
    const rows = await sql.unsafe(
      `select ${names} from ${quoteIdentifier(schemaName)}.${quoteIdentifier(tableName)} limit 100`
    )
    const serialized = JSON.stringify(rows, (_key, value: unknown) =>
      typeof value === "bigint" ? value.toString() : value
    )
    if (Buffer.byteLength(serialized, "utf8") > 1_000_000)
      throw new Error("Table response is too large")
    return {
      columns: cols.map((column) => column.columnName),
      rows: JSON.parse(serialized) as unknown[],
    }
  } finally {
    await sql.end({ timeout: 5 })
  }
}
