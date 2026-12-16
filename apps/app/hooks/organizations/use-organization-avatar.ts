import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { organizationAvatarQueryOptions } from "@/lib/organization-avatar-query"

export type OrganizationAvatarContentType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"

export function useOrganizationAvatar(slug: string) {
  const queryClient = useQueryClient()
  const avatarQuery = organizationAvatarQueryOptions(slug)
  const avatar = useQuery(avatarQuery)

  async function uploadAvatar(
    file: File,
    contentType: OrganizationAvatarContentType
  ) {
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
  }

  async function removeAvatar() {
    await client.rpc.organization.avatar.remove({ slug })
    await queryClient.invalidateQueries({ queryKey: avatarQuery.queryKey })
  }

  return {
    uploadedImageUrl: avatar.data?.imageUrl ?? null,
    uploadAvatar,
    removeAvatar,
  }
}
