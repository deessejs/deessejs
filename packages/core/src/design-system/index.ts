import {
  createAdminDesignSystemDraft,
  getAdminDesignSystemItem,
  getPublishedRegistryImage,
  getPublishedRegistryItem,
  listAdminDesignSystemItems,
  listPublishedDesignSystemEntries,
  listPublishedRegistryItems,
  publishAdminDesignSystemDraft,
  reviewAdminDesignSystemDraft,
  rollbackAdminDesignSystemPublication,
  saveAdminDesignSystemDraft,
  unpublishAdminDesignSystemItem,
  validateAdminDesignSystemDraft,
} from "./use-cases.js"
import {
  cleanupExpiredDesignSystemPreviewUploads,
  completeDesignSystemPreviewUpload,
  createDesignSystemPreviewLink,
  createDesignSystemPreviewUpload,
} from "./images.js"

export {
  createAdminDesignSystemDraft,
  getAdminDesignSystemItem,
  getPublishedRegistryItem,
  getPublishedRegistryImage,
  listPublishedDesignSystemEntries,
  listAdminDesignSystemItems,
  listPublishedRegistryItems,
  publishAdminDesignSystemDraft,
  reviewAdminDesignSystemDraft,
  rollbackAdminDesignSystemPublication,
  saveAdminDesignSystemDraft,
  unpublishAdminDesignSystemItem,
  validateAdminDesignSystemDraft,
  DesignSystemUseCaseError,
} from "./use-cases.js"
export {
  createDesignSystemPreviewUpload,
  completeDesignSystemPreviewUpload,
  createDesignSystemPreviewLink,
} from "./images.js"
export { cleanupExpiredDesignSystemPreviewUploads } from "./images.js"
export {
  designSystemContentDigest,
  parseFirstPartyRegistryDependency,
  parseDesignSystemDraft,
} from "./manifest.js"

export const designSystemCapabilities = Object.freeze({
  cleanupExpiredDesignSystemPreviewUploads,
  completeDesignSystemPreviewUpload,
  createAdminDesignSystemDraft,
  createDesignSystemPreviewLink,
  createDesignSystemPreviewUpload,
  getAdminDesignSystemItem,
  getPublishedRegistryImage,
  getPublishedRegistryItem,
  listAdminDesignSystemItems,
  listPublishedDesignSystemEntries,
  listPublishedRegistryItems,
  publishAdminDesignSystemDraft,
  reviewAdminDesignSystemDraft,
  rollbackAdminDesignSystemPublication,
  saveAdminDesignSystemDraft,
  unpublishAdminDesignSystemItem,
  validateAdminDesignSystemDraft,
})
