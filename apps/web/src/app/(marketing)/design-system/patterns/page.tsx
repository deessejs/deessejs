import { ReferenceScreen } from "@/app/(marketing)/design-system/reference-screen"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("patterns")

export default function Page() {
  return <ReferenceScreen id="patterns" />
}
