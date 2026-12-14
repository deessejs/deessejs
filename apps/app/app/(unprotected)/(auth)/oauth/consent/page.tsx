import { AuthContainer } from "@/components/auth"
import { OAuthConsentFormContainer } from "@/app/(unprotected)/(auth)/auth-forms"

export default function OAuthConsentPage() {
  return (
    <AuthContainer.Root>
      <AuthContainer.Header
        title="Connect an app"
        description="Review what this app can access before you continue."
      />
      <AuthContainer.Content>
        <OAuthConsentFormContainer />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
