import { inspectGitHubProjectConfig } from "./project-config.js"
import { listGitHubInstallationRepositories } from "./repositories.js"
import {
  exchangeGitHubAuthorizationCode,
  fetchGitHubUser,
  getGitHubUserAccessToken,
  saveGitHubUserConnection,
} from "./user-connection.js"
import {
  createGitHubProject,
  disconnectGitHubAppInstallation,
  findGitHubAppWorkspaceByOrganizationId,
  findGitHubAppWorkspaceForMember,
  getGitHubAccountTokenExpiry,
  getGitHubAppInstallation,
  getGitHubInstallationId,
  getGitHubProject,
  getGitHubProjectChecks,
  getGitHubProjects,
  getLatestGitHubProjectCheck,
  hasGitHubAccountConnection,
  linkGitHubAppInstallation,
  updateGitHubProjectDisplayName,
} from "./workspaces.js"

export {
  createGitHubInstallState,
  readGitHubInstallState,
  signGitHubInstallState,
} from "./install-state.js"
export {
  createGitHubOAuthState,
  createGitHubPkceChallenge,
  readGitHubOAuthState,
  signGitHubOAuthState,
} from "./oauth-state.js"
export {
  GitHubProjectConfigRequestError,
  inspectGitHubProjectConfig,
} from "./project-config.js"
export {
  GitHubRepositoryRequestError,
  listGitHubInstallationRepositories,
} from "./repositories.js"
export {
  decryptGitHubToken,
  encryptGitHubToken,
  exchangeGitHubAuthorizationCode,
  fetchGitHubUser,
  getGitHubUserAccessToken,
  saveGitHubUserConnection,
} from "./user-connection.js"
export {
  findGitHubAppWorkspaceByOrganizationId,
  findGitHubAppWorkspaceForMember,
  hasGitHubAccountConnection,
  linkGitHubAppInstallation,
  getGitHubAppInstallation,
  getGitHubAccountTokenExpiry,
  getGitHubInstallationId,
  getGitHubProjects,
  getGitHubProjectChecks,
  getGitHubProject,
  getLatestGitHubProjectCheck,
  updateGitHubProjectDisplayName,
  createGitHubProject,
  disconnectGitHubAppInstallation,
  type GitHubAppWorkspace,
} from "./workspaces.js"

export const githubAppCapabilities = Object.freeze({
  createGitHubProject,
  disconnectGitHubAppInstallation,
  exchangeGitHubAuthorizationCode,
  fetchGitHubUser,
  findGitHubAppWorkspaceByOrganizationId,
  findGitHubAppWorkspaceForMember,
  getGitHubAccountTokenExpiry,
  getGitHubAppInstallation,
  getGitHubInstallationId,
  getGitHubProject,
  getGitHubProjectChecks,
  getGitHubProjects,
  getGitHubUserAccessToken,
  getLatestGitHubProjectCheck,
  hasGitHubAccountConnection,
  inspectGitHubProjectConfig,
  linkGitHubAppInstallation,
  listGitHubInstallationRepositories,
  saveGitHubUserConnection,
  updateGitHubProjectDisplayName,
})
