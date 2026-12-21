"use client"

/**
 * Reusable product UI mockups for use-case pages.
 *
 * Sourced from apps/web/src/components/marketing/contracts-grid.tsx
 * (AuthFlowMockup, DbTerminalMockup, BillingWidgetMockup, OtelWaterfallMockup)
 * and re-exported here so the use-case pages can render them in larger
 * sections without duplicating Motion wiring.
 *
 * All mockups use viewport-driven animations (`whileInView`) so they
 * fire once when scrolled into view, then stay in their final state.
 * They respect `MotionConfig reducedMotion="user"` from the layout.
 */

export { AuthFlowMockup } from "@/components/product/mockups/auth-flow"
export { DbTerminalMockup } from "@/components/product/mockups/db-terminal"
export { BillingWidgetMockup } from "@/components/product/mockups/billing-widget"
export { OtelWaterfallMockup } from "@/components/product/mockups/otel-waterfall"
export { ApiEndpointMockup } from "@/components/product/mockups/api-endpoint"
export { CmsEditorMockup } from "@/components/product/mockups/cms-editor"
export { MultiTenantSwitcherMockup } from "@/components/product/mockups/multi-tenant-switcher"
export { AdminDashboardMockup } from "@/components/product/mockups/admin-dashboard"
export { AgentLoopMockup } from "@/components/product/mockups/agent-loop"
export { StreamingChatMockup } from "@/components/product/mockups/streaming-chat"
export { OnboardingMockup } from "@/components/product/mockups/onboarding"
export { ProductTableMockup } from "@/components/product/mockups/product-table"
export { QueueLogMockup } from "@/components/product/mockups/queue-log"
export { NotificationsInboxMockup } from "@/components/product/mockups/notifications-inbox"
export { KnowledgeRetrievalMockup } from "@/components/product/mockups/knowledge-retrieval"
