import {
  cleanupAvatars,
  completeAvatarUpload,
  createAvatarUpload,
  getOrganizationAvatar,
  getUserAvatar,
  removeOrganizationAvatar,
  removeUserAvatar,
} from "@/avatars/lifecycle.js"
import { resolveAvatarImageAccess } from "@/avatars/image-access.js"

export {
  AVATAR_INPUT_TYPES,
  AVATAR_MAX_BYTES,
  AVATAR_MAX_EDGE,
  AVATAR_MAX_PIXELS,
  InvalidAvatarError,
  normalizeAvatar,
} from "@/avatars/image.js"
export {
  cleanupAvatars,
  completeAvatarUpload,
  createAvatarUpload,
  getOrganizationAvatar,
  getUserAvatar,
  removeOrganizationAvatar,
  removeUserAvatar,
} from "@/avatars/lifecycle.js"
export {
  resolveAvatarStorage,
  type AvatarStoragePort,
  type AvatarStorageProvider,
} from "@/avatars/storage-port.js"
export { getAvatarStorage } from "@/avatars/storage.js"
export { resolveAvatarImageAccess } from "@/avatars/image-access.js"

export const avatarCapabilities = Object.freeze({
  cleanupAvatars,
  completeAvatarUpload,
  createAvatarUpload,
  getOrganizationAvatar,
  getUserAvatar,
  removeOrganizationAvatar,
  removeUserAvatar,
  resolveAvatarImageAccess,
})
