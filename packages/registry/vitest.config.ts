import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"
import { vitestConfig } from "@workspace/vitest-config"

export default defineConfig(
  vitestConfig({
    include: ["tests/**/*.test.ts"],
    setupFiles: [],
    alias: { "@/": fileURLToPath(new URL("./src/", import.meta.url)) },
  }),
)
