import { serverEnv } from "@workspace/env/server"
import { resolveFeatureFlagEnvironment } from "@/feature-flags/catalog.js"

export function currentFeatureFlagEnvironment() {
  return resolveFeatureFlagEnvironment({
    nodeEnv: serverEnv.NODE_ENV,
    vercelEnv: serverEnv.VERCEL_ENV,
  })
}
