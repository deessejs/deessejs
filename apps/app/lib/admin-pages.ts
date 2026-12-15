import {
  createAdminPages,
  type AdminPageComponentProps,
} from "deesse/plugins/admin"

import {
  BlockSubmissionsScreen,
  BlocksScreen,
  TemplatesScreen,
  TemplateSubmissionsScreen,
  DesignSystemItemEditScreen,
  DesignSystemItemScreen,
  DesignSystemItemNewScreen,
  FeatureFlagsScreen,
  PlaybookScreen,
  ProjectInquiriesScreen,
} from "@/lib/admin-screens"
import DesignSystemNewRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-new-redirect"
import DesignSystemRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-redirect"
import HomePage from "@/components/admin/screens/home.tsx"
import AdminIndexRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/index-redirect"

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
      component: BlocksScreen,
      group: "Catalog",
      order: 20,
    },
    {
      path: "blocks/submissions",
      title: "Block submissions",
      component: BlockSubmissionsScreen,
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
        DesignSystemItemScreen({ params: { itemId: String(params.itemId) } }),
      group: "Catalog",
    },
    {
      path: "design-system/:itemId/new",
      title: "New design system item",
      component: ({ params }: AdminPageComponentProps) =>
        DesignSystemItemNewScreen({
          params: { itemId: String(params.itemId) },
        }),
      group: "Catalog",
    },
    {
      path: "design-system/:itemId/:registryItemId",
      title: "Edit design system item",
      component: ({ params }: AdminPageComponentProps) =>
        DesignSystemItemEditScreen({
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
      component: FeatureFlagsScreen,
      group: "Operations",
      order: 80,
    },
    {
      path: "playbook",
      title: "Playbook signups",
      component: PlaybookScreen,
      group: "Intake",
      order: 70,
    },
    {
      path: "project-inquiries",
      title: "Project inquiries",
      component: ProjectInquiriesScreen,
      group: "Intake",
      order: 60,
    },
    {
      path: "templates",
      title: "Templates",
      component: TemplatesScreen,
      group: "Catalog",
      order: 40,
    },
    {
      path: "templates/submissions",
      title: "Publication requests",
      component: TemplateSubmissionsScreen,
      group: "Catalog",
      order: 50,
    },
  ],
})
