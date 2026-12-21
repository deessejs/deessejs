import { z } from "zod"

/** Input for changing a project's optional display name. Null clears it. */
export const ProjectDisplayNameUpdateV1 = z.object({
  displayName: z.string().trim().min(1).max(80).nullable(),
})

export type ProjectDisplayNameUpdateV1 = z.infer<
  typeof ProjectDisplayNameUpdateV1
>
