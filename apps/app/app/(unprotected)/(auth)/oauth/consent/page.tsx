import { Suspense } from "react"

import { AuthContainer } from "@/components/auth"
import { OAuthConsentPending } from "@/components/auth/oauth-consent-form"
import { OAuthConsentFormContainer } from "@/app/(unprotected)/(auth)/client"

export default function Page() {
  return (
    <AuthContainer.Root>
      <AuthContainer.Header
        title="Connect an app"
        description="Review what this app can access before you continue."
      />
      <AuthContainer.Content>
        <Suspense fallback={<OAuthConsentPending />}>
          <OAuthConsentFormContainer />
        </Suspense>
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
