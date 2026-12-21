import { listOrganizationTemplatesForMember } from "@/templates/organization-use-cases.js"
import {
  archiveOrganizationTemplate,
  archivePlatformTemplate,
  deleteOrganizationTemplateDraft,
  deletePlatformTemplateDraft,
} from "@/templates/lifecycle.js"
import {
  getCommunityTemplateCatalog,
  getPlatformTemplateCatalog,
  listCommunityTemplateCatalog,
  listPlatformTemplateCatalog,
  resolveCommunityTemplateCatalog,
  resolvePlatformTemplateCatalog,
} from "@/templates/catalog-persistence.js"
import { listPendingTemplatePublications } from "@/templates/publications-persistence.js"
import {
  approveTemplatePublication,
  rejectTemplatePublication,
} from "@/templates/publications.js"
import {
  createAdminPlatformTemplate,
  listAdminPlatformTemplatesForCaller,
  updateAdminPlatformTemplate,
} from "@/templates/admin-use-cases.js"
import { resolveTemplateImageAccess } from "@/templates/image-access.js"
import { cleanupTemplateImageUploads } from "@/templates/images.js"
import {
  createOrganizationTemplate,
  unpublishOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "@/templates/organization-persistence.js"
import { submitOrganizationTemplate } from "@/templates/organization-use-cases.js"

export {
  archiveOrganizationTemplate,
  archivePlatformTemplate,
  deleteOrganizationTemplateDraft,
  deletePlatformTemplateDraft,
  type TemplateDeleteScope,
} from "@/templates/lifecycle.js"
export {
  getCommunityTemplateCatalog,
  getPlatformTemplateCatalog,
  listCommunityTemplateCatalog,
  listPlatformTemplateCatalog,
  resolveCommunityTemplateCatalog,
  resolvePlatformTemplateCatalog,
} from "@/templates/catalog-persistence.js"
export {
  listPendingTemplatePublications,
} from "@/templates/publications-persistence.js"
export {
  approveTemplatePublication,
  rejectTemplatePublication,
} from "@/templates/publications.js"
export {
  createAdminPlatformTemplate,
  listAdminPlatformTemplatesForCaller,
  updateAdminPlatformTemplate,
} from "@/templates/admin-use-cases.js"
export { resolveTemplateImageAccess } from "@/templates/image-access.js"
export {
  InvalidTemplatePublicationSourceError,
  validateTemplatePublicationSource,
} from "@/templates/validate-publication-source.js"
export {
  InvalidTemplateSourceError,
  parseGitHubRepositoryUrl,
  type GitHubRepositorySource,
} from "@/templates/repository-source.js"
export {
  acquireTemplateRepository,
  acquireTemplateRepositoryRevision,
  TemplateSourceFetchError,
  type TemplateRepositoryObservation,
  type TemplateRepositoryProvider,
} from "@/templates/repository-acquisition.js"
export { storeTemplateRepositoryPreview } from "@/templates/repository-preview.js"
export {
  cleanupTemplateImageUploads,
  completeTemplateImageUpload,
  createTemplateImageUpload,
  detachSupersededPublicationImageReferences,
  hasActiveTemplateImageReferences,
  transitionPendingPublicationImageReference,
} from "@/templates/images.js"
export {
  resolveTemplateImageStorage,
  type TemplateImageStorage,
  type TemplateImageStorageProvider,
} from "@/templates/storage-port.js"
export {
  createOrganizationTemplate,
  unpublishOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "@/templates/organization-persistence.js"
export {
  listOrganizationTemplatesForMember,
  submitOrganizationTemplate,
} from "@/templates/organization-use-cases.js"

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
