import { AuthContainer } from "@/components/auth"
import { VerifyEmailViewContainer } from "@/app/(unprotected)/(auth)/client"

export default function Page() {
  return (
    <AuthContainer.Root>
      <AuthContainer.Content>
        <VerifyEmailViewContainer />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
