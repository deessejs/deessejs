import {
  createAdminPages,
  type AdminPageComponentProps,
} from "deesse/plugins/admin"

import BlocksPage from "@/components/admin/screens/blocks.tsx"
import BlockSubmissionsPage from "@/components/admin/screens/block-submissions.tsx"
import DesignSystemEditPage from "@/components/admin/screens/design-system-item-edit.tsx"
import DesignSystemNewPage from "@/components/admin/screens/design-system-item-new.tsx"
import DesignSystemItemPage from "@/components/admin/screens/design-system-item.tsx"
import DesignSystemNewRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-new-redirect"
import DesignSystemRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-redirect"
import FeatureFlagsPage from "@/components/admin/screens/feature-flags.tsx"
import HomePage from "@/components/admin/screens/home.tsx"
import AdminIndexRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/index-redirect"
import PlaybookPage from "@/components/admin/screens/playbook.tsx"
import ProjectInquiriesPage from "@/components/admin/screens/project-inquiries.tsx"
import TemplatesPage from "@/components/admin/screens/templates.tsx"
import TemplateSubmissionsPage from "@/components/admin/screens/template-submissions.tsx"

export const adminPages = createAdminPages({
  overview: false,
  pages: [
    { path: "", title: "Administration", component: AdminIndexRedirect },
    {
      path: "home",
      title: "Administration",
      component: HomePage,
      group: "Overview",
      order: 0,
    },
    {
      path: "blocks",
      title: "Blocks",
      component: BlocksPage,
      group: "Catalog",
      order: 20,
    },
    {
      path: "blocks/submissions",
      title: "Block submissions",
      component: BlockSubmissionsPage,
      group: "Catalog",
      order: 30,
    },
    {
      path: "design-system",
      title: "Design system",
      component: DesignSystemRedirect,
      group: "Catalog",
      order: 10,
    },
    {
      path: "design-system/new",
      title: "New design system item",
      component: DesignSystemNewRedirect,
      group: "Catalog",
    },
    {
      path: "design-system/:itemId",
      title: "Design system",
      component: ({ params }: AdminPageComponentProps) =>
        DesignSystemItemPage({ params: { itemId: String(params.itemId) } }),
      group: "Catalog",
    },
    {
      path: "design-system/:itemId/new",
      title: "New design system item",
      component: ({ params }: AdminPageComponentProps) =>
        DesignSystemNewPage({ params: { itemId: String(params.itemId) } }),
      group: "Catalog",
    },
    {
      path: "design-system/:itemId/:registryItemId",
      title: "Edit design system item",
      component: ({ params }: AdminPageComponentProps) =>
        DesignSystemEditPage({
          params: {
            itemId: String(params.itemId),
            registryItemId: String(params.registryItemId),
          },
        }),
      group: "Catalog",
    },
    {
      path: "feature-flags",
      title: "Feature flags",
      component: FeatureFlagsPage,
      group: "Operations",
      order: 80,
    },
    {
      path: "playbook",
      title: "Playbook signups",
      component: PlaybookPage,
      group: "Intake",
      order: 70,
    },
    {
      path: "project-inquiries",
      title: "Project inquiries",
      component: ProjectInquiriesPage,
      group: "Intake",
      order: 60,
    },
    {
      path: "templates",
      title: "Templates",
      component: TemplatesPage,
      group: "Catalog",
      order: 40,
    },
    {
      path: "templates/submissions",
      title: "Publication requests",
      component: TemplateSubmissionsPage,
      group: "Catalog",
      order: 50,
    },
  ],
})
