import type { InquiryProjectType, InquiryStatus } from "@/hooks/admin/use-project-inquiries"

export const statusLabels: Record<InquiryStatus, string> = {
  new: "New",
  in_review: "In review",
  qualified: "Qualified",
  closed: "Closed",
  spam: "Spam",
}

export const projectTypeLabels: Record<InquiryProjectType, string> = {
  mobile_app: "Mobile app",
  saas: "SaaS",
  api: "API",
  package_sdk: "Package / SDK",
  mcp_integration: "MCP integration",
  other: "Other / not sure",
}

export const inquiryDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

export function formatInquiryDate(value: string) {
  return `${inquiryDateFormatter.format(new Date(value))} UTC`
}
