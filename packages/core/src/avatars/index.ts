import {
  cleanupAvatars,
  completeAvatarUpload,
  createAvatarUpload,
  getOrganizationAvatar,
  getUserAvatar,
  removeOrganizationAvatar,
  removeUserAvatar,
} from "./lifecycle.js"
import { resolveAvatarImageAccess } from "./image-access.js"

export {
  AVATAR_INPUT_TYPES,
  AVATAR_MAX_BYTES,
  AVATAR_MAX_EDGE,
  AVATAR_MAX_PIXELS,
  InvalidAvatarError,
  normalizeAvatar,
} from "./image.js"
export {
  cleanupAvatars,
  completeAvatarUpload,
  createAvatarUpload,
  getOrganizationAvatar,
  getUserAvatar,
  removeOrganizationAvatar,
  removeUserAvatar,
} from "./lifecycle.js"
export {
  resolveAvatarStorage,
  type AvatarStoragePort,
  type AvatarStorageProvider,
} from "./storage-port.js"
export { getAvatarStorage } from "./storage.js"
export { resolveAvatarImageAccess } from "./image-access.js"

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
