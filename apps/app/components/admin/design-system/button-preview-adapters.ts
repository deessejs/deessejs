import { buttonVariants } from "@workspace/ui/components/button"
import { getButtonPreviewClassName } from "@deessejs/ui/preview-adapters/button"

export type ButtonPreviewProfile = "radix" | "base-ui"

const provenance = {
  radix: "@workspace/ui/src/components/button.tsx, radix-ui 1.6.1",
  "base-ui": "@deessejs/ui/src/button.tsx, @base-ui/react 1.9.0",
} as const

export function getButtonPreviewProvenance(profile: ButtonPreviewProfile): string {
  return provenance[profile]
}

function includesValue<const Values extends readonly string[]>(values: Values, value: string): value is Values[number] {
  return values.some((candidate) => candidate === value)
}

export function getTrustedButtonPreview(
  profile: ButtonPreviewProfile,
  variant: string,
  size: string,
): string {
  if (profile === "radix") {
    const variants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const
    const sizes = ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const
    if (!includesValue(variants, variant) || !includesValue(sizes, size)) {
      throw new Error("This Button variant or size is not available in the Radix adapter.")
    }
    return buttonVariants({ variant, size })
  }
  const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const
  const sizes = ["default", "sm", "lg", "icon"] as const
  if (!includesValue(variants, variant) || !includesValue(sizes, size)) {
    throw new Error("This Button variant or size is not available in the Base UI adapter.")
  }
  return getButtonPreviewClassName(variant, size)
}
