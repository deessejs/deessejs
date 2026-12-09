import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { admin } from "../../../src/plugins/admin/index.js"
import { AdminPage } from "../../../src/plugins/admin/next.js"
import { ClientPage } from "./fixtures/client-page.js"

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ host: "localhost" })),
}))

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`)
  }),
}))

describe("AdminPage Client Component boundary", () => {
  it("passes only serializable route props to a registered Client Component", async () => {
    const registration = admin({ pages: [
      { path: "design-system/:itemId/:registryItemId", title: "Edit", component: ClientPage },
    ] })
    const pages = registration.definition.handler(
      registration.definition.args.parse(registration.args),
    ).pages
    const page = await AdminPage({
      pages,
      getSession: vi.fn(async () => ({
        session: { id: "session-1" },
        user: { id: "user-1", email: "admin@example.test", role: "admin" },
      })),
      path: "design-system/components/card",
      renderLayout: ({ children }) => children,
    })

    const html = renderToStaticMarkup(page)
    expect(html).toContain('data-props="params"')
    expect(html).toContain("card")
  })
})
