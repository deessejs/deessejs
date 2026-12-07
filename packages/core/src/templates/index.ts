export {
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
  approveTemplatePublication,
  listPendingTemplatePublications,
  rejectTemplatePublication,
} from "./publications-persistence.js"
export {
  createAdminPlatformTemplate,
  listAdminPlatformTemplates,
  platformTemplateSlugExists,
  updateAdminPlatformTemplate,
} from "./admin-persistence.js"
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
  getOrganizationTemplateForSubmission,
  listCurrentOrganizationTemplatePublications,
  listOrganizationTemplatePublications,
  listOrganizationTemplates,
  submitOrganizationTemplate,
  unpublishOrganizationTemplate,
  withdrawOrganizationTemplateSubmission,
} from "./organization-persistence.js"
