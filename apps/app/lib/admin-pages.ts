import { createAdminPages, type AdminPageComponentProps } from "deesse/plugins/admin"

import BlocksPage from "@/app/(protected)/admin/[[...adminPath]]/screens/blocks"
import BlockSubmissionsPage from "@/app/(protected)/admin/[[...adminPath]]/screens/block-submissions"
import DesignSystemEditPage from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-item-edit"
import DesignSystemNewPage from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-item-new"
import DesignSystemItemPage from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-item"
import DesignSystemNewRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-new-redirect"
import DesignSystemRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/design-system-redirect"
import FeatureFlagsPage from "@/app/(protected)/admin/[[...adminPath]]/screens/feature-flags"
import HomePage from "@/app/(protected)/admin/[[...adminPath]]/screens/home"
import AdminIndexRedirect from "@/app/(protected)/admin/[[...adminPath]]/screens/index-redirect"
import PlaybookPage from "@/app/(protected)/admin/[[...adminPath]]/screens/playbook"
import ProjectInquiriesPage from "@/app/(protected)/admin/[[...adminPath]]/screens/project-inquiries"
import TemplatesPage from "@/app/(protected)/admin/[[...adminPath]]/screens/templates"
import TemplateSubmissionsPage from "@/app/(protected)/admin/[[...adminPath]]/screens/template-submissions"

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
