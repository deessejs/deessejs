import { describe, expect, it, vi } from "vitest"

vi.mock("@workspace/database", () => ({
  db: new Proxy({}, {
    get() {
      throw new Error("database proxy was accessed during configuration import")
    },
  }),
}))

vi.mock("@workspace/env/server", () => ({
  serverEnv: new Proxy({}, {
    get() {
      throw new Error("server environment was validated during configuration import")
    },
  }),
}))

describe("first-party declarative configuration import", () => {
  it("creates the framework declaration without initializing the database or reading server env", async () => {
    const config = await import("../src/index.js")

    expect(config.deesse).toBeDefined()
  })
})
