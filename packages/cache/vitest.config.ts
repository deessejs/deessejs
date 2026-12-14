import { fileURLToPath } from "node:url"

import { vitestConfig } from "@workspace/vitest-config"
import { defineConfig, mergeConfig } from "vitest/config"

export default mergeConfig(
  vitestConfig({ setupFiles: [] }),
  defineConfig({
    resolve: {
      alias: {
        "@/": fileURLToPath(new URL("./src/", import.meta.url)),
      },
    },
  })
)
