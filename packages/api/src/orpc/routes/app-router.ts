import { organizationRouter } from "./organization/index.js"
import { templatesRouter } from "./template/catalog.js"
import { adminPlaybookSignupsRouter, playbookRouter } from "./playbook.js"
import { adminTemplatesRouter } from "./admin/templates.js"
import { githubAppRouter } from "./github-app.js"
import { organizationTemplatesRouter } from "./organization/templates.js"
import { adminTemplatePublicationsRouter } from "./admin/template-publications.js"
import { organizationAvatarRouter, profileAvatarRouter } from "./avatars.js"
import { organizationBlocksRouter } from "./organization/blocks.js"
import { adminBlockPublicationsRouter } from "./admin/block-publications.js"
import { adminBlocksRouter } from "./admin/blocks.js"
import { blocksRouter } from "./blocks.js"
import { managedReleasesRouter } from "./managed/releases.js"
import {
  adminProjectInquiriesRouter,
  projectInquiriesRouter,
} from "./project-inquiries.js"
import { managedDatabasesRouter } from "./managed/databases.js"
import { featureFlagsRouter } from "./feature-flags.js"
import { adminDesignSystemRouter } from "./admin-design-system.js"
import { newsletterRouter } from "./newsletter.js"

export const appRouter = {
  blocks: blocksRouter,
  managedReleases: managedReleasesRouter,
  projectInquiries: projectInquiriesRouter,
  templates: templatesRouter,
  admin: {
    blocks: adminBlocksRouter,
    projectInquiries: adminProjectInquiriesRouter,
    playbookSignups: adminPlaybookSignupsRouter,
    designSystem: adminDesignSystemRouter,
    templates: {
      ...adminTemplatesRouter,
      publications: adminTemplatePublicationsRouter,
      blockPublications: adminBlockPublicationsRouter,
    },
  },
  organization: {
    ...organizationRouter,
    avatar: organizationAvatarRouter,
    templates: organizationTemplatesRouter,
    blocks: organizationBlocksRouter,
  },
  profile: { avatar: profileAvatarRouter },
  githubApp: githubAppRouter,
  managedDatabases: managedDatabasesRouter,
  featureFlags: featureFlagsRouter,
  playbook: playbookRouter,
  newsletter: newsletterRouter,
}

export type AppRouter = typeof appRouter
