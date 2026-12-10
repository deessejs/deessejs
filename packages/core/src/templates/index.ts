import { listOrganizationTemplatesForMember } from "./organization-use-cases.js"
import {
  archiveOrganizationTemplate,
  archivePlatformTemplate,
  deleteOrganizationTemplateDraft,
  deletePlatformTemplateDraft,
} from "./lifecycle.js"
import {
  getCommunityTemplateCatalog,
  getPlatformTemplateCatalog,
  listCommunityTemplateCatalog,
  listPlatformTemplateCatalog,
  resolveCommunityTemplateCatalog,
  resolvePlatformTemplateCatalog,
} from "./catalog-persistence.js"
import { listPendingTemplatePublications } from "./publications-persistence.js"
import {
  approveTemplatePublication,
  rejectTemplatePublication,
} from "./publications.js"
import {
  createAdminPlatformTemplate,
  listAdminPlatformTemplatesForCaller,
  updateAdminPlatformTemplate,
} from "./admin-use-cases.js"
import { resolveTemplateImageAccess } from "./image-access.js"
import { cleanupTemplateImageUploads } from "./images.js"
import {
  createOrganizationTemplate,
  unpublishOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "./organization-persistence.js"
import { submitOrganizationTemplate } from "./organization-use-cases.js"

export {
  archiveOrganizationTemplate,
  archivePlatformTemplate,
  deleteOrganizationTemplateDraft,
  deletePlatformTemplateDraft,
  type TemplateDeleteScope,
} from "./lifecycle.js"
export {
  getCommunityTemplateCatalog,
  getPlatformTemplateCatalog,
  listCommunityTemplateCatalog,
  listPlatformTemplateCatalog,
  resolveCommunityTemplateCatalog,
  resolvePlatformTemplateCatalog,
} from "./catalog-persistence.js"
export {
  listPendingTemplatePublications,
} from "./publications-persistence.js"
export {
  approveTemplatePublication,
  rejectTemplatePublication,
} from "./publications.js"
export {
  createAdminPlatformTemplate,
  listAdminPlatformTemplatesForCaller,
  updateAdminPlatformTemplate,
} from "./admin-use-cases.js"
export { resolveTemplateImageAccess } from "./image-access.js"
export {
  InvalidTemplatePublicationSourceError,
  validateTemplatePublicationSource,
} from "./validate-publication-source.js"
export {
  InvalidTemplateSourceError,
  parseGitHubRepositoryUrl,
  type GitHubRepositorySource,
} from "./repository-source.js"
export {
  acquireTemplateRepository,
  acquireTemplateRepositoryRevision,
  TemplateSourceFetchError,
  type TemplateRepositoryObservation,
  type TemplateRepositoryProvider,
} from "./repository-acquisition.js"
export { storeTemplateRepositoryPreview } from "./repository-preview.js"
export {
  cleanupTemplateImageUploads,
  completeTemplateImageUpload,
  createTemplateImageUpload,
  detachSupersededPublicationImageReferences,
  hasActiveTemplateImageReferences,
  transitionPendingPublicationImageReference,
} from "./images.js"
export {
  resolveTemplateImageStorage,
  type TemplateImageStorage,
  type TemplateImageStorageProvider,
} from "./storage-port.js"
export {
  createOrganizationTemplate,
  unpublishOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "./organization-persistence.js"
export {
  listOrganizationTemplatesForMember,
  submitOrganizationTemplate,
} from "./organization-use-cases.js"

export const templateCapabilities = Object.freeze({
  approveTemplatePublication,
  archiveOrganizationTemplate,
  archivePlatformTemplate,
  cleanupTemplateImageUploads,
  createAdminPlatformTemplate,
  createOrganizationTemplate,
  deleteOrganizationTemplateDraft,
  deletePlatformTemplateDraft,
  getCommunityTemplateCatalog,
  getPlatformTemplateCatalog,
  listAdminPlatformTemplatesForCaller,
  listCommunityTemplateCatalog,
  listPendingTemplatePublications,
  listPlatformTemplateCatalog,
  listOrganizationTemplatesForMember,
  rejectTemplatePublication,
  resolveCommunityTemplateCatalog,
  resolvePlatformTemplateCatalog,
  resolveTemplateImageAccess,
  submitOrganizationTemplate,
  unpublishOrganizationTemplate,
  updateAdminPlatformTemplate,
  withdrawOrganizationTemplateSubmission,
})
