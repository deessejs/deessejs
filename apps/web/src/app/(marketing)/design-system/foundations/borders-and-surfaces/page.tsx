import { ReferencePage } from "@/components/design-system/reference-page"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("foundations.surfaces")

export default function Page() {
  return <ReferencePage id="foundations.surfaces" />
}
