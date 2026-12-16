import { z } from "zod"

/** Safe, transport-independent summary of one expected failure. */
export const failureDescriptorSchema = z.object({
  id: z.string().min(1),
  category: z.enum([
    "not-found",
    "forbidden",
    "bad-request",
    "conflict",
    "precondition",
    "unavailable",
  ]),
  safeMessage: z.string(),
  safeData: z.record(z.string(), z.unknown()),
  legacyCli: z
    .object({
      code: z.enum([
        "not_found",
        "network_error",
        "parse_error",
        "cli_outdated",
        "cli_device_denied",
        "cli_device_expired",
      ]),
      hint: z.string().optional(),
    })
    .optional(),
})

export type FailureDescriptor = z.infer<typeof failureDescriptorSchema>
