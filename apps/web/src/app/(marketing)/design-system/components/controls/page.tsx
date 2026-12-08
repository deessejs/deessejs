import { ReferencePage } from "@/components/design-system/reference-page"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("components.controls")

export default function Page() {
  return <ReferencePage id="components.controls" />
}
