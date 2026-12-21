import { z } from "zod"
import { ProjectInquirySubmissionV1, PROJECT_INQUIRY_PROJECT_TYPES } from "@workspace/contracts/v1"

export const PROJECT_TYPE_LABELS: Record<
  (typeof PROJECT_INQUIRY_PROJECT_TYPES)[number],
  string
> = {
  mobile_app: "Mobile application",
  saas: "SaaS product",
  api: "API or backend",
  package_sdk: "Package or SDK",
  mcp_integration: "MCP integration",
  other: "Other or not sure yet",
}

export const projectInquiryFormSchema = ProjectInquirySubmissionV1.omit({
  idempotencyKey: true,
})
export type ProjectInquiryFormInput = z.input<typeof projectInquiryFormSchema>
export type ProjectInquiryFormOutput = z.output<typeof projectInquiryFormSchema>

export const EMPTY_VALUES: ProjectInquiryFormInput = {
  fullName: "",
  workEmail: "",
  projectTypes: [],
  message: "",
  companyName: "",
  companySize: "",
  companyWebsite: "",
}

export function toggleProjectType(
  selectedTypes: ProjectInquiryFormOutput["projectTypes"],
  type: ProjectInquiryFormOutput["projectTypes"][number],
  checked: boolean | "indeterminate",
) {
  return checked
    ? [...selectedTypes, type]
    : selectedTypes.filter((selected) => selected !== type)
}
