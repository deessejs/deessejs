export type ButtonPreviewVariant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link"
export type ButtonPreviewSize = "default" | "sm" | "lg" | "icon"

const variants: Record<ButtonPreviewVariant, string> = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
  ghost: "hover:bg-accent hover:text-accent-foreground",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  link: "text-primary underline-offset-4 hover:underline",
}

const sizes: Record<ButtonPreviewSize, string> = {
  default: "h-9 px-4 py-2",
  sm: "h-8 rounded-md px-3 text-xs",
  lg: "h-10 rounded-md px-8",
  icon: "size-9",
}

const base = "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"

export function getButtonPreviewClassName(variant: ButtonPreviewVariant, size: ButtonPreviewSize): string {
  return `${base} ${variants[variant]} ${sizes[size]}`
}
