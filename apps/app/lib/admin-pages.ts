import { createAdminPages } from "deesse/plugins/admin"

import {
  BlockSubmissionsScreen,
  BlocksScreen,
  TemplatesScreen,
  TemplateSubmissionsScreen,
  FeatureFlagsScreen,
  PlaybookScreen,
  ProjectInquiriesScreen,
} from "@/lib/admin-screens"
import HomePage from "@/components/admin/screens/home"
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
