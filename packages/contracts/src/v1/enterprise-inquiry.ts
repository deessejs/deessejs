import { z } from "zod"

const contactFields = {
  fullName: z.string().trim().min(1).max(200),
  workEmail: z.string().trim().email().max(320),
  idempotencyKey: z.string().uuid(),
}

/** Submission payload consumed by the public Enterprise and Delivery forms. */
export const EnterpriseInquirySubmissionV1 = z.discriminatedUnion(
  "requestType",
  [
    z.object({
      ...contactFields,
      requestType: z.literal("enterprise"),
      companyName: z.string().trim().min(1).max(200),
      message: z.string().trim().min(20).max(10_000),
      companySize: z.string().trim().min(1).max(100).optional(),
      companyWebsite: z.string().trim().min(1).url().max(2048).optional(),
      countryCode: z
        .string()
        .trim()
        .min(1)
        .regex(/^[A-Za-z]{2}$/)
        .optional(),
      region: z.string().trim().min(1).max(200).optional(),
    }),
    z.object({
      ...contactFields,
      requestType: z.literal("delivery"),
      companyName: z.string().trim().min(1).max(200).optional(),
      repositoryUrl: z.string().trim().url().max(2048),
      architecture: z.enum([
        "saas-multi-tenant",
        "e-commerce",
        "internal-portal",
        "top-of-funnel",
      ]),
      targetDatabaseCloud: z.string().trim().min(1).max(500),
      deadline: z.enum(["under-2-weeks", "1-month", "flexible"]),
    }),
  ]
)

/** Safe receipt returned by the public submission endpoint. */
export const EnterpriseInquiryAcceptedV1 = z.object({
  accepted: z.literal(true),
  inquiryId: z.string().uuid(),
})

export type EnterpriseInquirySubmissionV1 = z.infer<
  typeof EnterpriseInquirySubmissionV1
>
export type EnterpriseInquiryAcceptedV1 = z.infer<
  typeof EnterpriseInquiryAcceptedV1
>
