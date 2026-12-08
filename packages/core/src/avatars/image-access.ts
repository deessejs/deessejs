import {
  findOrganizationAvatarImage,
  findPersonalAvatarImage,
  isSharedAvatarImage,
} from "@workspace/database/queries/image-access"

export async function resolveAvatarImageAccess(
  objectId: string,
  viewerId?: string
): Promise<{ objectKey: string } | null> {
  if (!viewerId) return null
  const personal = await findPersonalAvatarImage({ objectId, viewerId })
  if (personal?.userId === viewerId) return { objectKey: personal.objectKey }
  if (
    personal &&
    (await isSharedAvatarImage({ objectId, viewerId }))
  ) {
    return { objectKey: personal.objectKey }
  }
  const organization = await findOrganizationAvatarImage({ objectId, viewerId })
  return organization ? { objectKey: organization.objectKey } : null
}
