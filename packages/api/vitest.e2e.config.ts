import { defineConfig } from "vitest/config"
import { vitestConfig } from "@workspace/vitest-config"
import { fileURLToPath } from "node:url"

import type { UserConfig } from "vitest/config"

const shared = vitestConfig({
  include: ["tests/e2e/**/*.e2e.ts"],
  testTimeout: 60_000,
  hookTimeout: 30_000,
})

const config: UserConfig = {
  ...shared,
  resolve: {
    alias: [
      {
        find: /^@\/client\.js$/,
        replacement: fileURLToPath(
          new URL("../database/src/client.ts", import.meta.url)
        ),
      },
      {
        find: /^@\/schema\//,
        replacement: fileURLToPath(
          new URL("../database/src/schema/", import.meta.url)
        ),
      },
      {
        find: /^@\/queries\//,
        replacement: fileURLToPath(
          new URL("../database/src/queries/", import.meta.url)
        ),
      },
      {
        find: /^@\//,
        replacement: fileURLToPath(new URL("./src/", import.meta.url)),
      },
      {
        find: /^@workspace\/database\/schema$/,
        replacement: fileURLToPath(
          new URL("../database/src/schema/index.ts", import.meta.url)
        ),
      },
      {
        find: /^@workspace\/database$/,
        replacement: fileURLToPath(
          new URL("../database/src/index.ts", import.meta.url)
        ),
      },
      {
        find: /^drizzle-orm$/,
        replacement: fileURLToPath(
          new URL("../database/node_modules/drizzle-orm", import.meta.url)
        ),
      },
    ],
  },
  test: {
    ...(shared.test ?? {}),
    server: {
      deps: {
        inline: ["@workspace/database"],
      },
    },
    globalSetup: "./tests/globalSetup.ts",
  },
}

export default defineConfig(config)
