import { SettingsCard, SettingsPage } from "@/components/settings"
import { ProfileHeaderCard } from "@/containers/settings/profile-header-card"
import { EmailFormContainer, PasswordFormContainer } from "@/containers/settings/account-forms"

export default function ProfilePage() {
	return (
		<SettingsPage
			title="Profile"
			description="Manage your account information, email, and password."
		>
			<SettingsCard
				title="Public profile"
				description="Manage your name and uploaded avatar."
			>
				<ProfileHeaderCard />
			</SettingsCard>

			<SettingsCard
				title="Email"
				description="Change the email associated with your account. A verification link will be sent."
			>
				<EmailFormContainer />
			</SettingsCard>

			<SettingsCard
				title="Password"
				description="Change your account password. Use a strong one you don't use elsewhere."
			>
				<PasswordFormContainer />
			</SettingsCard>
		</SettingsPage>
	)
}
