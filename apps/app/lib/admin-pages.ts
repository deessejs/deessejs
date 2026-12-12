import { createAdminPages, type AdminPageComponentProps } from "deesse/plugins/admin"

import BlocksPage from "@/components/admin/pages/blocks"
import BlockSubmissionsPage from "@/components/admin/pages/block-submissions"
import DesignSystemEditPage from "@/components/admin/pages/design-system-item-edit"
import DesignSystemNewPage from "@/components/admin/pages/design-system-item-new"
import DesignSystemItemPage from "@/components/admin/pages/design-system-item"
import DesignSystemNewRedirect from "@/components/admin/pages/design-system-new-redirect"
import DesignSystemRedirect from "@/components/admin/pages/design-system-redirect"
import FeatureFlagsPage from "@/components/admin/pages/feature-flags"
import HomePage from "@/components/admin/pages/home"
import AdminIndexRedirect from "@/components/admin/pages/index-redirect"
import PlaybookPage from "@/components/admin/pages/playbook"
import ProjectInquiriesPage from "@/components/admin/pages/project-inquiries"
import TemplatesPage from "@/components/admin/pages/templates"
import TemplateSubmissionsPage from "@/components/admin/pages/template-submissions"

export const adminPages = createAdminPages({
  overview: false,
  pages: [
    { path: "", title: "Administration", component: AdminIndexRedirect },
    { path: "home", title: "Administration", component: HomePage, group: "Overview", order: 0 },
    { path: "blocks", title: "Blocks", component: BlocksPage, group: "Catalog", order: 20 },
    { path: "blocks/submissions", title: "Block submissions", component: BlockSubmissionsPage, group: "Catalog", order: 30 },
    { path: "design-system", title: "Design system", component: DesignSystemRedirect, group: "Catalog", order: 10 },
    { path: "design-system/new", title: "New design system item", component: DesignSystemNewRedirect, group: "Catalog" },
    { path: "design-system/:itemId", title: "Design system", component: ({ params }: AdminPageComponentProps) => DesignSystemItemPage({ params: { itemId: String(params.itemId) } }), group: "Catalog" },
    { path: "design-system/:itemId/new", title: "New design system item", component: ({ params }: AdminPageComponentProps) => DesignSystemNewPage({ params: { itemId: String(params.itemId) } }), group: "Catalog" },
    { path: "design-system/:itemId/:registryItemId", title: "Edit design system item", component: ({ params }: AdminPageComponentProps) => DesignSystemEditPage({ params: { itemId: String(params.itemId), registryItemId: String(params.registryItemId) } }), group: "Catalog" },
    { path: "feature-flags", title: "Feature flags", component: FeatureFlagsPage, group: "Operations", order: 80 },
    { path: "playbook", title: "Playbook signups", component: PlaybookPage, group: "Intake", order: 70 },
    { path: "project-inquiries", title: "Project inquiries", component: ProjectInquiriesPage, group: "Intake", order: 60 },
    { path: "templates", title: "Templates", component: TemplatesPage, group: "Catalog", order: 40 },
    { path: "templates/submissions", title: "Publication requests", component: TemplateSubmissionsPage, group: "Catalog", order: 50 },
  ],
})
