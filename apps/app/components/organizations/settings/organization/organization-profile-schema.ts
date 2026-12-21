import { z } from "zod"
import { hasControlCharacters } from "@/components/organizations/settings/organization/organization-profile-utils"

export const organizationProfileSchema = z.object({
  name: z
    .string()
    .min(1)
    .refine((value) => [...value].length <= 100, {
      message: "Use 100 characters or fewer.",
    })
    .refine((value) => !hasControlCharacters(value), {
      message: "Control characters are not allowed.",
    })
    .refine((value) => value === value.trim(), {
      message: "Remove spaces at the beginning or end.",
    }),
  logo: z
    .string()
    .max(2048)
    .refine(
      (value) => {
        if (!value) return true
        try {
          const url = new URL(value)
          return url.protocol === "https:" && !url.username && !url.password
        } catch {
          return false
        }
      },
      { message: "Enter a valid HTTPS image URL." }
    ),
})
