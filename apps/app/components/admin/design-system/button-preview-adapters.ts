import * as React from "react"
import { Button as RadixButton } from "@workspace/ui/components/button"
import { Button as BaseUiButton } from "@deessejs/ui"

export type ButtonPreviewProfile = "radix" | "base-ui"

const provenance = {
  radix: "@workspace/ui/src/components/button.tsx, radix-ui 1.6.1",
  "base-ui": "@deessejs/ui/src/button.tsx, @base-ui/react 1.9.0",
} as const

const RADIX_VARIANTS = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const
const RADIX_SIZES = ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const
const BASE_UI_VARIANTS = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const
const BASE_UI_SIZES = ["default", "sm", "lg", "icon"] as const

type SafeButtonAttributes = {
  title?: string
  "aria-label"?: string
  type?: "button"
  disabled?: boolean
}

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
  attributes: SafeButtonAttributes,
  children: React.ReactNode,
): React.ReactElement {
  const props = { ...attributes, type: "button" as const, tabIndex: -1 as const }
  if (profile === "radix") {
    if (!includesValue(RADIX_VARIANTS, variant) || !includesValue(RADIX_SIZES, size)) {
      throw new Error("This Button variant or size is not available in the Radix adapter.")
    }
    return React.createElement(RadixButton, { ...props, variant, size }, children)
  }
  if (!includesValue(BASE_UI_VARIANTS, variant) || !includesValue(BASE_UI_SIZES, size)) {
    throw new Error("This Button variant or size is not available in the Base UI adapter.")
  }
  return React.createElement(BaseUiButton, { ...props, variant, size }, children)
}
