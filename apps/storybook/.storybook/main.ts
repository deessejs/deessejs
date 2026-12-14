import type { StorybookConfig } from "@storybook/react-vite"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { mergeConfig, normalizePath } from "vite"

const webSource = fileURLToPath(new URL("../../web/src", import.meta.url))
const cookiesSource = fileURLToPath(
  new URL("../../../packages/cookies/src", import.meta.url)
)
const normalizedCookiesSource = normalizePath(cookiesSource)

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  features: {
    componentsManifest: true,
  },
  docs: {
    autodocs: "tag",
  },
  viteFinal: async (config) =>
    mergeConfig(config, {
      plugins: [
        {
          name: "resolve-cookie-package-source-alias",
          enforce: "pre",
          resolveId(source, importer) {
            if (
              !source.startsWith("@/") ||
              !importer ||
              !normalizePath(importer).startsWith(`${normalizedCookiesSource}/`)
            ) {
              return null
            }

            return this.resolve(
              resolve(cookiesSource, source.slice(2)),
              importer,
              { skipSelf: true }
            )
          },
        },
      ],
      resolve: {
        alias: {
          // Keep the app header's routing deterministic in Storybook.
          "@/lib/app-config": fileURLToPath(
            new URL("../stories/mocks/app-config.ts", import.meta.url)
          ),
          "next/image": fileURLToPath(
            new URL("../stories/mocks/next-image.tsx", import.meta.url)
          ),
          "next/link": fileURLToPath(
            new URL("../stories/mocks/next-link.tsx", import.meta.url)
          ),
          "next/navigation": fileURLToPath(
            new URL("../stories/mocks/next-navigation.ts", import.meta.url)
          ),
          "@": webSource,
        },
      },
    }),
}

export default config
