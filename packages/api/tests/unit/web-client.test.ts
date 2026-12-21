import { describe, expect, it, vi } from "vitest"
import { createWebClient } from "../../src/client/web.js"

describe("createWebClient", () => {
  it("passes the actual procedure URL to its requestInit hook", async () => {
    const requestUrl = vi.fn()
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("fixture fetch"))))
    const client = createWebClient({
      url: "https://api.example.test/api/v1/rpc",
      requestInit: (init, _options, url) => {
        requestUrl(url)
        return init
      },
    })

    try {
      await expect(client.templates.community.list(undefined)).rejects.toThrow("fixture fetch")

      expect(requestUrl).toHaveBeenCalledOnce()
      expect(requestUrl).toHaveBeenCalledWith(
        "https://api.example.test/api/v1/rpc/templates/community/list"
      )
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
