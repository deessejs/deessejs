import { ReferenceScreen } from "@/app/(marketing)/design-system/reference-screen"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("components")

export default function Page() {
  return <ReferenceScreen id="components" />
}
