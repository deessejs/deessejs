import { organizationCapabilities } from "./organization/index.js"
import { templateCapabilities } from "./templates/index.js"
import { blockCapabilities } from "./blocks/index.js"
import { playbookCapabilities } from "./playbook/index.js"

const coreCapabilities = Object.freeze({
  organization: organizationCapabilities,
  templates: templateCapabilities,
  blocks: blockCapabilities,
  playbook: playbookCapabilities,
})

export const createCoreClient = () =>
  Object.freeze({ ...coreCapabilities })

export type CoreClient = ReturnType<typeof createCoreClient>
