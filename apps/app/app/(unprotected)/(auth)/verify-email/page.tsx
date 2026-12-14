import { AuthContainer } from "@/components/auth"
import { VerifyEmailPageContainer } from "@/containers/auth/auth-forms"

export default function VerifyEmailPage() {
	return (
		<AuthContainer.Root>
			<AuthContainer.Content>
				<VerifyEmailPageContainer />
			</AuthContainer.Content>
		</AuthContainer.Root>
	)
}
