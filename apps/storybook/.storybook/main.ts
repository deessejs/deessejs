import type { StorybookConfig } from "@storybook/react-vite"
import { fileURLToPath } from "node:url"
import { mergeConfig } from "vite"

const webSource = fileURLToPath(new URL("../../web/src", import.meta.url))
const cookiesSource = fileURLToPath(
  new URL("../../../packages/cookies/src", import.meta.url)
)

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
          "@/content/cookie-policy": `${cookiesSource}/content/cookie-policy.tsx`,
          "@/store/cookie-consent": `${cookiesSource}/store/cookie-consent.ts`,
          "@/components/preferences-button": `${cookiesSource}/components/preferences-button.tsx`,
          "@/components/cookie-consent": `${cookiesSource}/components/cookie-consent.tsx`,
          "@": webSource,
        },
      },
    }),
}

export default config
