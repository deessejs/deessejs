import { ReferenceScreen } from "@/components/design-system/reference-screen"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("foundations.color")

export default function Page() {
  return <ReferenceScreen id="foundations.color" />
}
