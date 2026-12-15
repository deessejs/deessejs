import { ReferenceScreen } from "@/components/design-system/reference-screen.tsx"
import { getReferenceMetadata } from "@/components/design-system/data"

export const metadata = getReferenceMetadata("foundations.spacing")

export default function Page() {
  return <ReferenceScreen id="foundations.spacing" />
}
