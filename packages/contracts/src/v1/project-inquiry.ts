import { z } from "zod"

export const PROJECT_INQUIRY_PROJECT_TYPES = [
  "mobile_app",
  "saas",
  "api",
  "package_sdk",
  "mcp_integration",
  "other",
] as const

// "other" is the combined Other / not sure selection.
const projectTypeSchema = z.enum(PROJECT_INQUIRY_PROJECT_TYPES)
const optionalText = (maximumLength: number) =>
  z
    .string()
    .trim()
    .max(maximumLength)
    .optional()
    .transform((value) => value || undefined)

const optionalWebsite = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .transform((value) => value || undefined)
  .pipe(z.string().url().max(2048).optional())

/** Submission payload consumed by the unified public project inquiry form. */
export const ProjectInquirySubmissionV1 = z.object({
  fullName: z.string().trim().min(1).max(200),
  workEmail: z.string().trim().email().max(320),
  projectTypes: z
    .array(projectTypeSchema)
    .min(1)
    .max(PROJECT_INQUIRY_PROJECT_TYPES.length)
    .refine((values) => new Set(values).size === values.length, {
      message: "Project types must be unique.",
    }),
  message: z.string().trim().min(20).max(2_000),
  companyName: optionalText(200),
  companySize: optionalText(100),
  companyWebsite: optionalWebsite,
  idempotencyKey: z.string().uuid(),
})

/** Safe receipt returned by the public submission endpoint. */
export const ProjectInquiryAcceptedV1 = z.object({
  accepted: z.literal(true),
  inquiryId: z.string().uuid(),
})

export type ProjectInquirySubmissionV1 = z.infer<
  typeof ProjectInquirySubmissionV1
>
export type ProjectInquiryAcceptedV1 = z.infer<typeof ProjectInquiryAcceptedV1>
