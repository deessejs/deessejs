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
  // The cold import loads the full Better Auth, React and Stripe graph. It took
  // about 4.0 s to 5.1 s on CI runners, so the default 5 s test timeout is too tight.
  it("creates the framework declaration without initializing the database or reading server env", async () => {
    const config = await import("../src/index.js")

    expect(config.getDeesse).toBeTypeOf("function")
  }, 30_000)
})
