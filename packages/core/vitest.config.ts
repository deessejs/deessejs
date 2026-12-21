import { fileURLToPath } from "node:url"
import { vitestConfig } from "@workspace/vitest-config"

export default vitestConfig({
  setupFiles: [],
  alias: { "@/": fileURLToPath(new URL("./src/", import.meta.url)) },
})
