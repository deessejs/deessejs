import * as React from "react"
import { Button as BaseButton } from "@base-ui/react/button"

import { cn } from "./cn.js"
import { getButtonPreviewClassName } from "./button-preview.js"

type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link"
type ButtonSize = "default" | "sm" | "lg" | "icon"

export type ButtonProps = React.ComponentProps<typeof BaseButton> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(getButtonPreviewClassName(variant, size), className)}
      {...props}
    />
  )
}

export { Button }
