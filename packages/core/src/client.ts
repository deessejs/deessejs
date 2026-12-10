import { organizationCapabilities } from "./organization/index.js"
import { templateCapabilities } from "./templates/index.js"
import { blockCapabilities } from "./blocks/index.js"

const coreCapabilities = Object.freeze({
  organization: organizationCapabilities,
  templates: templateCapabilities,
  blocks: blockCapabilities,
})

export const createCoreClient: () => typeof coreCapabilities = () =>
  Object.freeze({ ...coreCapabilities })

export type CoreClient = ReturnType<typeof createCoreClient>
