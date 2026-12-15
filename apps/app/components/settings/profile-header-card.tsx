"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { getInitials } from "@/lib/initials"
import { useForm } from "@tanstack/react-form"
import { ProfileAvatarControls } from "@/components/settings/profile-avatar-controls"

const avatarContentTypes = ["image/jpeg", "image/png", "image/webp"] as const

/**
 * Combined "Public profile" card on /account/settings/profile: avatar
 * (with a disabled Change avatar button as V1 placeholder) and name
 * form. The email is read-only here; the Email card below handles
 * changes.
 */
export function ProfileHeaderCard({
  user,
  avatarUrl,
  uploadedAvatar,
  onUpdateName,
  onChangeAvatar,
  onRemoveAvatar,
}: {
  user: {
    name?: string | null | undefined
    email: string
    image?: string | null | undefined
  } | null
  avatarUrl: string
  uploadedAvatar: boolean
  onUpdateName: (name: string) => Promise<string | null>
  onChangeAvatar: (file: File) => Promise<void>
  onRemoveAvatar: () => Promise<void>
}) {
  const [displayName, setDisplayName] = useState(user?.name ?? "")
  const [submitting, setSubmitting] = useState(false)
  const [saved, setSaved] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const profileForm = useForm({
    defaultValues: { name: displayName },
    onSubmit: async ({ value }) => {
      const nextName = value.name
      if (!nextName.trim()) return
      setSubmitting(true)
      const error = await onUpdateName(nextName.trim())
      setSubmitting(false)
      if (error) {
        toast.error(error)
        return
      }
      setSaved(true)
      setDisplayName(nextName)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  async function handleAvatarChange(file: File | undefined) {
    if (!file) return
    const contentType = avatarContentTypes.find((type) => type === file.type)
    if (!contentType) {
      toast.error("Choose a JPEG, PNG, or WebP image.")
      return
    }
    setAvatarBusy(true)
    try {
      await onChangeAvatar(file)
      toast.success("Avatar updated")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update avatar"
      )
    } finally {
      setAvatarBusy(false)
    }
  }

  async function handleAvatarRemove() {
    setAvatarBusy(true)
    try {
      await onRemoveAvatar()
      toast.success("Uploaded avatar removed")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not remove avatar"
      )
    } finally {
      setAvatarBusy(false)
    }
  }

  const name = user?.name ?? ""
  const email = user?.email ?? ""
  const initials = getInitials(name, email)

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <ProfileAvatarControls
        avatarUrl={avatarUrl || user?.image || ""}
        showAvatarImage={Boolean(avatarUrl || user?.image)}
        uploadedAvatar={uploadedAvatar}
        name={name}
        email={email}
        initials={initials}
        busy={avatarBusy}
        onChange={(file) => void handleAvatarChange(file)}
        onRemove={() => void handleAvatarRemove()}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void profileForm.handleSubmit()
        }}
        className="flex flex-1 flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium">
            Name
          </label>
          <profileForm.Field name="name">
            {(field) => (
              <Input
                id="name"
                name="name"
                value={field.state.value}
                onChange={(e) => {
                  field.handleChange(e.target.value)
                  setDisplayName(e.target.value)
                }}
                autoComplete="name"
                placeholder="Your name"
              />
            )}
          </profileForm.Field>
        </div>

        {saved && (
          <p className="text-sm text-green-600 dark:text-green-400">
            Changes saved.
          </p>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={submitting || displayName === name}>
            {submitting ? "Saving…" : saved ? "Saved" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  )
}
