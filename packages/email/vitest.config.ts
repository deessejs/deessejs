import { defineConfig } from "vitest/config"
import { vitestConfig } from "@workspace/vitest-config"
import { fileURLToPath } from "node:url"

export default defineConfig(
  vitestConfig({
    alias: { "@/": fileURLToPath(new URL("./src/", import.meta.url)) },
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
    coverage: {
      include: ["src/**/*.ts", "src/**/*.tsx"],
    },
  })
)
