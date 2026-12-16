import { AuthContainer } from "@/components/auth"
import { ResetPasswordFormContainer } from "@/app/(unprotected)/(auth)/client"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const params = await searchParams
  const token = params.token ?? ""

  return (
    <AuthContainer.Root>
      <AuthContainer.Header
        title="Reset password"
        description="Choose a new password for your account."
      />
      <AuthContainer.Content>
        <ResetPasswordFormContainer token={token} />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
