import { beforeEach, describe, expect, it, vi } from "vitest"

const query = vi.hoisted(() => ({ unsafe: vi.fn(), end: vi.fn() }))
vi.mock("postgres", () => ({ default: vi.fn(() => query) }))

import { grantMigrationPrivileges } from "../../src/adapters/managed-databases/neon.js"

describe("managed database migration grants", () => {
  beforeEach(() => vi.clearAllMocks())

  it("idempotently grants database and public schema creation to the app role", async () => {
    await grantMigrationPrivileges("postgresql://owner:secret@host/db", "neondb", "ds_app_role")

    expect(query.unsafe).toHaveBeenNthCalledWith(
      1,
      'GRANT CREATE ON DATABASE "neondb" TO "ds_app_role"'
    )
    expect(query.unsafe).toHaveBeenNthCalledWith(
      2,
      'GRANT USAGE, CREATE ON SCHEMA public TO "ds_app_role"'
    )
    expect(query.end).toHaveBeenCalledOnce()
  })

  it("quotes identifiers before granting", async () => {
    await grantMigrationPrivileges("postgresql://owner:secret@host/db", 'db"name', 'app"role')
    expect(query.unsafe).toHaveBeenCalledWith(
      'GRANT CREATE ON DATABASE "db""name" TO "app""role"'
    )
  })
})
