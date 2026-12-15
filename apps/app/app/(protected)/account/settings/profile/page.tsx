"use client"

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { safeRedirect } from "@workspace/utils/safe-redirect"
import { SettingsCard, SettingsShell } from "@/components/settings"
import { ProfileHeaderCard } from "@/components/settings/profile-header-card"
import { EmailForm } from "@/components/settings/email-form"
import { PasswordForm } from "@/components/settings/password-form"

const profileAvatarQueryOptions = () =>
  queryOptions({
    queryKey: ["profile", "avatar"],
    queryFn: () => client.rpc.profile.avatar.get(),
    retry: false,
  })

const avatarContentTypes = ["image/jpeg", "image/png", "image/webp"] as const

export default function ProfilePage() {
  const queryClient = useQueryClient()
  const { data: session } = client.auth.useSession()
  const avatar = useQuery({
    ...profileAvatarQueryOptions(),
    enabled: Boolean(session?.user),
  })

  async function changeAvatar(file: File) {
    const contentType = avatarContentTypes.find((type) => type === file.type)
    if (!contentType) throw new Error("Choose a JPEG, PNG, or WebP image.")
    const upload = await client.rpc.profile.avatar.createUpload({
      contentType,
      byteSize: file.size,
    })
    const response = await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: upload.requiredHeaders,
      body: file,
    })
    if (!response.ok) throw new Error("Could not upload this image.")
    await client.rpc.profile.avatar.complete({ uploadId: upload.uploadId })
    await queryClient.invalidateQueries({
      queryKey: profileAvatarQueryOptions().queryKey,
    })
  }

  async function removeAvatar() {
    await client.rpc.profile.avatar.remove()
    await queryClient.invalidateQueries({
      queryKey: profileAvatarQueryOptions().queryKey,
    })
  }

  const user = session?.user ?? null
  const uploadedAvatar = avatar.data?.imageUrl ?? ""
  return (
    <SettingsShell
      title="Profile"
      description="Manage your account information, email, and password."
    >
      <SettingsCard
        title="Public profile"
        description="Manage your name and uploaded avatar."
      >
        <ProfileHeaderCard
          user={user}
          avatarUrl={uploadedAvatar}
          uploadedAvatar={Boolean(uploadedAvatar)}
          onUpdateName={async (name) => {
            const result = await client.auth.updateUser({ name })
            return result.error?.message ?? null
          }}
          onChangeAvatar={changeAvatar}
          onRemoveAvatar={removeAvatar}
        />
      </SettingsCard>

      <SettingsCard
        title="Email"
        description="Change the email associated with your account. A verification link will be sent."
      >
        <EmailForm
          onSend={(email) =>
            client.auth.sendVerificationEmail({
              email,
              callbackURL: safeRedirect("/verify-email"),
            })
          }
        />
      </SettingsCard>

      <SettingsCard
        title="Password"
        description="Change your account password. Use a strong one you don't use elsewhere."
      >
        <PasswordForm
          onChangePassword={(input) => client.auth.changePassword(input)}
        />
      </SettingsCard>
    </SettingsShell>
  )
}
