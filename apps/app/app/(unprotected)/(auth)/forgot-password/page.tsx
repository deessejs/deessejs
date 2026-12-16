import { AuthContainer } from "@/components/auth"
import { ForgotPasswordFormContainer } from "@/app/(unprotected)/(auth)/client"

export default function ForgotPasswordPage() {
  return (
    <AuthContainer.Root>
      <AuthContainer.Header
        title="Forgot password"
        description="Enter your email and we'll send you a reset link."
      />
      <AuthContainer.Content>
        <ForgotPasswordFormContainer />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
