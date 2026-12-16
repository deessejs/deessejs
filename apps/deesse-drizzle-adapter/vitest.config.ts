import { defineConfig } from "vitest/config"
import { vitestConfig } from "@workspace/vitest-config"
import { fileURLToPath } from "node:url"

export default defineConfig(
  vitestConfig({
    testTimeout: 30000,
    hookTimeout: 30000,
    setupFiles: [],
    alias: { "@/": fileURLToPath(new URL("./src/", import.meta.url)) },
  })
)
