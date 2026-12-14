import { defineConfig } from "vitest/config"
import { vitestConfig } from "@workspace/vitest-config"
import { fileURLToPath } from "node:url"

import type { UserConfig } from "vitest/config"

const shared = vitestConfig({
  include: [],
  setupFiles: [],
  coverage: {
    include: ["src/**/*.ts"],
    exclude: [
      "**/*.test.ts",
      "**/dist/**",
      "**/*.d.ts",
      "src/migrations/**",
      "src/http/hono-adapter.ts",
      "src/http/mount-rpc.ts",
    ],
  },
})

// Layer the API-specific globalSetup on top of the shared config.
// `vitestConfig` does not expose `globalSetup` as an override
// (it only forwards a fixed allowlist of keys), so we add it
// here without touching the shared package.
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
        find: /^@workspace\/database\/queries\/design-system\/items$/,
        replacement: fileURLToPath(
          new URL(
            "../database/src/queries/design-system/items.ts",
            import.meta.url
          )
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
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts", "tests/contract/**/*.test.ts"],
          setupFiles: [
            fileURLToPath(new URL("./tests/unit-env.ts", import.meta.url)),
            "@workspace/env/server",
          ],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: [
            fileURLToPath(
              new URL("./tests/integration-env.ts", import.meta.url)
            ),
            "@workspace/env/server",
          ],
          globalSetup: "./tests/globalSetup.ts",
        },
      },
    ],
  },
}

export default defineConfig(config)
