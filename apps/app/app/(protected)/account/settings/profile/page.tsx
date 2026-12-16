import { SettingsCard, SettingsShell } from "@/components/settings"
import {
  EmailChangeClient,
  PasswordChangeClient,
  ProfileHeaderClient,
} from "@/app/(protected)/account/settings/profile/client"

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
        <ProfileHeaderClient />
      </SettingsCard>

      <SettingsCard
        title="Email"
        description="Change the email associated with your account. A verification link will be sent."
      >
        <EmailChangeClient />
      </SettingsCard>

      <SettingsCard
        title="Password"
        description="Change your account password. Use a strong one you don't use elsewhere."
      >
        <PasswordChangeClient />
      </SettingsCard>
    </SettingsShell>
  )
}
