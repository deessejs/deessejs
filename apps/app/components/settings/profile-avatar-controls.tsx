"use client"

import { useRef } from "react"

import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

export function ProfileAvatarControls({
  avatarUrl,
  showAvatarImage,
  uploadedAvatar,
  name,
  email,
  initials,
  busy,
  onChange,
  onRemove,
}: {
  avatarUrl: string
  showAvatarImage: boolean
  uploadedAvatar: boolean
  name: string
  email: string
  initials: string
  busy: boolean
  onChange: (file: File | undefined) => void
  onRemove: () => void
}) {
  const avatarInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-col items-center gap-3 sm:w-48">
      <Avatar className="size-24 rounded-lg">
        {showAvatarImage ? (
          <AvatarImage src={avatarUrl} alt={name || email} />
        ) : null}
        <AvatarFallback className="rounded-lg text-2xl">
          {initials}
        </AvatarFallback>
      </Avatar>
      <Input
        ref={avatarInputRef}
        className="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        aria-label="Choose an avatar image"
        onChange={(event) => {
          onChange(event.currentTarget.files?.[0])
          event.currentTarget.value = ""
        }}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={busy}
          onClick={() => avatarInputRef.current?.click()}
        >
          {busy ? "Saving..." : "Change avatar"}
        </Button>
        {uploadedAvatar ? (
          <Button
            variant="ghost"
            size="sm"
            type="button"
            disabled={busy}
            onClick={onRemove}
          >
            Remove upload
          </Button>
        ) : null}
      </div>
    </div>
  )
}
