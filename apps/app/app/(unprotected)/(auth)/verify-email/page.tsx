import { AuthContainer } from "@/components/auth"
import { VerifyEmailViewContainer } from "@/app/(unprotected)/(auth)/auth-forms"

export default function VerifyEmailView() {
	return (
		<AuthContainer.Root>
			<AuthContainer.Content>
				<VerifyEmailViewContainer />
			</AuthContainer.Content>
		</AuthContainer.Root>
	)
}
