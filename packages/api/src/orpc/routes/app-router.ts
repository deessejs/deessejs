import { organizationRouter } from "@/orpc/routes/organization/index.js"
import { templatesRouter } from "@/orpc/routes/template/catalog.js"
import { adminPlaybookSignupsRouter, playbookRouter } from "@/orpc/routes/playbook.js"
import { adminTemplatesRouter } from "@/orpc/routes/admin/templates.js"
import { githubAppRouter } from "@/orpc/routes/github-app.js"
import { organizationTemplatesRouter } from "@/orpc/routes/organization/templates.js"
import { adminTemplatePublicationsRouter } from "@/orpc/routes/admin/template-publications.js"
import { organizationAvatarRouter, profileAvatarRouter } from "@/orpc/routes/avatars.js"
import { organizationBlocksRouter } from "@/orpc/routes/organization/blocks.js"
import { adminBlockPublicationsRouter } from "@/orpc/routes/admin/block-publications.js"
import { adminBlocksRouter } from "@/orpc/routes/admin/blocks.js"
import { blocksRouter } from "@/orpc/routes/blocks.js"
import { managedReleasesRouter } from "@/orpc/routes/managed/releases.js"
import {
  adminProjectInquiriesRouter,
  projectInquiriesRouter,
} from "@/orpc/routes/project-inquiries.js"
import { managedDatabasesRouter } from "@/orpc/routes/managed/databases.js"
import { featureFlagsRouter } from "@/orpc/routes/feature-flags.js"
import { adminDesignSystemRouter } from "@/orpc/routes/admin-design-system.js"
import { newsletterRouter } from "@/orpc/routes/newsletter.js"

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
