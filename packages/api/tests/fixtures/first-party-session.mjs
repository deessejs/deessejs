import { randomUUID } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"
import { hashPassword } from "better-auth/crypto"
import postgres from "postgres"

const [action, fixturePath] = process.argv.slice(2)
const databaseUrl = process.env.API_TEST_DATABASE_URL
if (process.env.API_TEST_DATABASE_DISPOSABLE !== "true" || !databaseUrl) {
  throw new Error("An explicit disposable API_TEST_DATABASE_URL is required")
}

const parsedUrl = new URL(databaseUrl)
if (parsedUrl.hostname !== "localhost" && parsedUrl.hostname !== "127.0.0.1") {
  throw new Error("The parity fixture only accepts a loopback database URL")
}
const expectedDatabaseName =
  process.env.CI === "true" ? "/test" : "/deesse_pr724_parity"
if (parsedUrl.pathname !== expectedDatabaseName) {
  throw new Error(
    `Disposable parity database must be named ${expectedDatabaseName}`,
  )
}

if (action === "validate") {
  process.stdout.write("Disposable parity database URL accepted\n")
} else {
  if (!fixturePath) throw new Error("A fixture file path is required")
  const sql = postgres(databaseUrl, { max: 1, prepare: false })

  try {
    if (action === "seed") {
      const userId = `pr724-user-${randomUUID()}`
      const email = `${userId}@example.invalid`
      const sessionId = `pr724-session-${randomUUID()}`
      const token = `pr724-token-${randomUUID()}`
      const now = new Date()

      await sql`
      INSERT INTO "user" (
        id, name, email, email_verified, created_at, updated_at,
        role, banned, ban_reason, ban_expires
      ) VALUES (
        ${userId}, ${"PR 724 test fixture"}, ${email}, true, ${now}, ${now},
        ${"user"}, false, null, null
      )
    `
      await sql`
      INSERT INTO "session" (
        id, expires_at, token, created_at, updated_at, user_id,
        active_organization_id
      ) VALUES (
        ${sessionId}, ${new Date(Date.now() + 60 * 60 * 1000)}, ${token},
        ${now}, ${now}, ${userId}, null
      )
    `
      await writeFile(
        fixturePath,
        JSON.stringify({ userId, email, sessionId, token }),
        { mode: 0o600 },
      )
    } else if (action === "seed-auth") {
      const fixture = {
        password: `Pr724-${randomUUID()}-Local!`,
        organizationId: `pr724-org-${randomUUID()}`,
        organizationSlug: `pr724-${randomUUID()}`,
        users: {},
      }
      const createdUserIds = []
      let organizationCreated = false

      try {
        const createUser = async (label) => {
          const userId = `pr724-auth-${randomUUID()}`
          const email = `pr724-${label}-${randomUUID()}@example.invalid`
          const now = new Date()
          const passwordHash = await hashPassword(fixture.password)
          await sql`
            INSERT INTO "user" (
              id, name, email, email_verified, created_at, updated_at,
              role, banned, ban_reason, ban_expires
            ) VALUES (
              ${userId}, ${`PR 724 ${label}`}, ${email}, true, ${now}, ${now},
              ${"user"}, false, null, null
            )
          `
          createdUserIds.push(userId)
          await sql`
            INSERT INTO "account" (
              id, account_id, provider_id, user_id, password, created_at, updated_at
            ) VALUES (
              ${`pr724-account-${randomUUID()}`}, ${userId}, ${"credential"},
              ${userId}, ${passwordHash}, ${now}, ${now}
            )
          `
          fixture.users[label] = { id: userId, email }
        }

        await createUser("owner")
        await createUser("member")
        await createUser("outsider")

        const now = new Date()
        await sql`
          INSERT INTO "organization" (id, name, slug, logo, created_at, metadata)
          VALUES (
            ${fixture.organizationId}, ${"PR 724 parity organization"},
            ${fixture.organizationSlug}, null, ${now}, null
          )
        `
        organizationCreated = true

        await sql`
          INSERT INTO "member" (id, organization_id, user_id, role, created_at)
          VALUES
            (${`pr724-member-${randomUUID()}`}, ${fixture.organizationId}, ${fixture.users.owner.id}, ${"owner"}, ${now}),
            (${`pr724-member-${randomUUID()}`}, ${fixture.organizationId}, ${fixture.users.member.id}, ${"member"}, ${now})
        `

        await writeFile(fixturePath, JSON.stringify(fixture), { mode: 0o600 })
      } catch (error) {
        if (organizationCreated) {
          await sql`DELETE FROM "organization" WHERE id = ${fixture.organizationId}`
        }
        if (createdUserIds.length > 0) {
          await sql`DELETE FROM "user" WHERE id = ANY(${createdUserIds})`
        }
        throw error
      }
    } else if (action === "cleanup") {
      try {
        const fixture = JSON.parse(await readFile(fixturePath, "utf8"))
        if (typeof fixture.organizationId === "string") {
          await sql`DELETE FROM "organization" WHERE id = ${fixture.organizationId}`
        }
        if (Array.isArray(fixture.users)) {
          const userIds = fixture.users
            .map((user) => user?.id)
            .filter((userId) => typeof userId === "string")
          if (userIds.length > 0) {
            await sql`DELETE FROM "user" WHERE id = ANY(${userIds})`
          }
        } else if (fixture.users && typeof fixture.users === "object") {
          const userIds = Object.values(fixture.users)
            .map((user) => user?.id)
            .filter((userId) => typeof userId === "string")
          if (userIds.length > 0) {
            await sql`DELETE FROM "user" WHERE id = ANY(${userIds})`
          }
        }
        if (typeof fixture.userId === "string") {
          await sql`DELETE FROM "user" WHERE id = ${fixture.userId}`
        }
      } catch (error) {
        if (error?.code !== "ENOENT") throw error
      }
    } else {
      throw new Error(
        "Usage: first-party-session.mjs seed|seed-auth|cleanup|validate [fixture-file]",
      )
    }
  } finally {
    await sql.end()
  }
}
