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
} from "@/design-system/use-cases.js"
import {
  cleanupExpiredDesignSystemPreviewUploads,
  completeDesignSystemPreviewUpload,
  createDesignSystemPreviewLink,
  createDesignSystemPreviewUpload,
} from "@/design-system/images.js"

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
} from "@/design-system/use-cases.js"
export {
  createDesignSystemPreviewUpload,
  completeDesignSystemPreviewUpload,
  createDesignSystemPreviewLink,
} from "@/design-system/images.js"
export { cleanupExpiredDesignSystemPreviewUploads } from "@/design-system/images.js"
export {
  designSystemContentDigest,
  parseFirstPartyRegistryDependency,
  parseDesignSystemDraft,
} from "@/design-system/manifest.js"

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
