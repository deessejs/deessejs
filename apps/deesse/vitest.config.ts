import { fileURLToPath } from "node:url"
import { vitestConfig } from "@workspace/vitest-config"

// `@/auth/*` also points into the framework package, as in tsconfig.json, because
// the tests load its auth configuration by relative path.
export default vitestConfig({
  setupFiles: [],
  alias: {
    "@/auth/": fileURLToPath(new URL("../../packages/deesse/src/auth/", import.meta.url)),
    "@/": fileURLToPath(new URL("./src/", import.meta.url)),
  },
})
