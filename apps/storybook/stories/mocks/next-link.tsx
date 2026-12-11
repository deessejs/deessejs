import { forwardRef } from "react"
import type { AnchorHTMLAttributes } from "react"

type StorybookLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
> & {
  href: string
}

const StorybookLink = forwardRef<HTMLAnchorElement, StorybookLinkProps>(
  ({ href, ...props }, ref) => <a ref={ref} href={href} {...props} />
)

StorybookLink.displayName = "StorybookLink"

export default StorybookLink
