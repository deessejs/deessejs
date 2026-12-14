import { defineConfig } from "vitest/config"
import { vitestConfig } from "@workspace/vitest-config"
import { fileURLToPath } from "node:url"

export default defineConfig(
  vitestConfig({
    alias: { "@/": fileURLToPath(new URL("./src/", import.meta.url)) },
    coverage: {
      include: ["src/**/*.ts"],
      exclude: [
        "**/*.test.ts",
        "**/dist/**",
        "**/*.d.ts",
        "src/migrations/**",
      ],
    },
  }),
)
