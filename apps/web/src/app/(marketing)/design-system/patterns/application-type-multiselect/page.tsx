import { ReferencePage } from "@/components/design-system/reference-page"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata(
  "patterns.application-type-multiselect"
)

export default function Page() {
  return <ReferencePage id="patterns.application-type-multiselect" />
}
