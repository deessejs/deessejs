import { ReferencePage } from "@/components/design-system/reference-page"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("foundations.typography")

export default function Page() {
  return <ReferencePage id="foundations.typography" />
}
