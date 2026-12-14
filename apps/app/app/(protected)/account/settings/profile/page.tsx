import { SettingsCard, SettingsShell } from "@/components/settings"
import { ProfileHeaderCard } from "@/app/(protected)/account/settings/profile/profile-header-card"
import { EmailFormContainer, PasswordFormContainer } from "@/app/(protected)/account/settings/account-forms"

export default function ProfilePage() {
	return (
		<SettingsShell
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
		</SettingsShell>
	)
}
