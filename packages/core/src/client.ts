import { organizationCapabilities } from "./organization/index.js"
import { templateCapabilities } from "./templates/index.js"
import { blockCapabilities } from "./blocks/index.js"
import { playbookCapabilities } from "./playbook/index.js"
import { featureFlagCapabilities } from "./feature-flags/index.js"
import { projectInquiryCapabilities } from "./project-inquiries/index.js"
import { designSystemCapabilities } from "./design-system/index.js"
import { managedDatabaseCapabilities } from "./managed-databases/index.js"
import { managedReleaseCapabilities } from "./managed-releases/index.js"
import { avatarCapabilities } from "./avatars/index.js"
import { githubAppCapabilities } from "./integrations/github-app/index.js"
import { provisionManagedVercelProject, readManagedVercelProject } from "./managed-vercel-projects.js"

const coreCapabilities = Object.freeze({
  organization: organizationCapabilities,
  templates: templateCapabilities,
  blocks: blockCapabilities,
  playbook: playbookCapabilities,
  featureFlags: featureFlagCapabilities,
  projectInquiries: projectInquiryCapabilities,
  designSystem: designSystemCapabilities,
  managedDatabases: managedDatabaseCapabilities,
  managedReleases: managedReleaseCapabilities,
  avatars: avatarCapabilities,
  githubApp: githubAppCapabilities,
  managedVercelProjects: Object.freeze({
    provisionManagedVercelProject,
    readManagedVercelProject,
  }),
})

export const createCoreClient = () =>
  Object.freeze({ ...coreCapabilities })

export type CoreClient = ReturnType<typeof createCoreClient>
