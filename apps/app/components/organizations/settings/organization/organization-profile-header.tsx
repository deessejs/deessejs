"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

const avatarContentTypes = ["image/jpeg", "image/png", "image/webp"] as const

function isSafeLogoPreview(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && !url.username && !url.password
  } catch {
    return false
  }
}

export function OrganizationAvatar({
  name,
  logo,
  canManage,
  uploadedImageUrl,
  onUploadAvatar,
  onRemoveAvatar,
}: {
  name: string
  logo: string | null
  canManage: boolean
  uploadedImageUrl: string | null
  onUploadAvatar: (
    file: File,
    contentType: (typeof avatarContentTypes)[number]
  ) => Promise<void>
  onRemoveAvatar: () => Promise<void>
}) {
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)

  async function handleAvatarChange(file: File | undefined) {
    if (!file) return
    const contentType = avatarContentTypes.find((type) => type === file.type)
    if (!contentType) {
      toast.error("Choose a JPEG, PNG, or WebP image.")
      return
    }
    setAvatarBusy(true)
    try {
      await onUploadAvatar(file, contentType)
      toast.success("Organization avatar updated")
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
      toast.success("Uploaded organization avatar removed")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not remove avatar"
      )
    } finally {
      setAvatarBusy(false)
    }
  }

  const initials = name.trim().slice(0, 2).toUpperCase() || "?"
  const avatarUrl = uploadedImageUrl ?? logo ?? ""

  return (
    <>
      <div className="flex items-center gap-4">
        <Avatar className="size-16 rounded-lg">
          {(uploadedImageUrl || isSafeLogoPreview(logo ?? "")) && (
            <AvatarImage
              src={avatarUrl}
              alt={`${name} logo`}
              referrerPolicy="no-referrer"
            />
          )}
          <AvatarFallback className="rounded-lg text-xl">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-lg font-semibold">{name}</h2>
          <p className="text-sm text-muted-foreground">Organization profile</p>
        </div>
      </div>

      {canManage ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            ref={avatarInputRef}
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={avatarBusy}
            aria-label="Choose an organization avatar"
            onChange={(event) => {
              void handleAvatarChange(event.currentTarget.files?.[0]).then(
                () => undefined
              )
              event.currentTarget.value = ""
            }}
          />
          <Button
            variant="outline"
            size="sm"
            type="button"
            disabled={avatarBusy}
            onClick={() => avatarInputRef.current?.click()}
          >
            {avatarBusy ? "Saving..." : "Change avatar"}
          </Button>
          {uploadedImageUrl && (
            <Button
              variant="ghost"
              size="sm"
              type="button"
              disabled={avatarBusy}
              onClick={() => void handleAvatarRemove().then(() => undefined)}
            >
              Remove upload
            </Button>
          )}
        </div>
      ) : null}
    </>
  )
}
