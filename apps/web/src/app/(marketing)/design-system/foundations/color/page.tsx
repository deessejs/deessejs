import { ReferencePage } from "@/components/design-system/reference-page"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("foundations.color")

export default function Page() {
  return <ReferencePage id="foundations.color" />
}
