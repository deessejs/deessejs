"use client"

import { useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { CopyIcon } from "lucide-react"
import { organizationAvatarQueryOptions } from "@/lib/organization-avatar-query"

const avatarContentTypes = ["image/jpeg", "image/png", "image/webp"] as const

function isSafeLogoPreview(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && !url.username && !url.password
  } catch {
    return false
  }
}

export function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const codePoint = character.codePointAt(0)
    if (codePoint === undefined) continue
    if (codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f)) {
      return true
    }
  }
  return false
}

export function OrganizationAvatar({
  slug,
  name,
  logo,
  canManage,
}: {
  slug: string
  name: string
  logo: string | null
  canManage: boolean
}) {
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const avatarQuery = organizationAvatarQueryOptions(slug)
  const avatar = useQuery(avatarQuery)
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
      const upload = await client.rpc.organization.avatar.createUpload({
        slug,
        contentType,
        byteSize: file.size,
      })
      const response = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: upload.requiredHeaders,
        body: file,
      })
      if (!response.ok) throw new Error("Could not upload this image.")
      await client.rpc.organization.avatar.complete({
        slug,
        uploadId: upload.uploadId,
      })
      await queryClient.invalidateQueries({ queryKey: avatarQuery.queryKey })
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
      await client.rpc.organization.avatar.remove({ slug })
      await queryClient.invalidateQueries({ queryKey: avatarQuery.queryKey })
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
  const avatarUrl = avatar.data?.imageUrl ?? logo ?? ""

  return (
    <>
      <div className="flex items-center gap-4">
        <Avatar className="size-16 rounded-lg">
          {(avatar.data?.imageUrl || isSafeLogoPreview(logo ?? "")) && (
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
          {avatar.data?.imageUrl && (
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

export function CopyButton({ value, label }: { value: () => string; label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value())
          toast.success(`${label} copied`)
        } catch {
          toast.error(`Could not copy ${label.toLowerCase()}`)
        }
      }}
    >
      <CopyIcon className="size-4" aria-hidden />
    </Button>
  )
}
