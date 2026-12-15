import { AuthContainer } from "@/components/auth"
import { LoginFormContainer } from "../../client"

export default function Page() {
  return (
    <AuthContainer.Root>
      <AuthContainer.Header
        title="Sign in to continue"
        description="Sign in to DeesseJS to continue connecting your account."
      />
      <AuthContainer.Content>
        <LoginFormContainer continueOAuthFlow />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
