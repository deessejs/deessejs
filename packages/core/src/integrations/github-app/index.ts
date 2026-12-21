import { inspectGitHubProjectConfig } from "@/integrations/github-app/project-config.js"
import { listGitHubInstallationRepositories } from "@/integrations/github-app/repositories.js"
import {
  exchangeGitHubAuthorizationCode,
  fetchGitHubUser,
  getGitHubUserAccessToken,
  saveGitHubUserConnection,
} from "@/integrations/github-app/user-connection.js"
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
} from "@/integrations/github-app/workspaces.js"

export {
  createGitHubInstallState,
  readGitHubInstallState,
  signGitHubInstallState,
} from "@/integrations/github-app/install-state.js"
export {
  createGitHubOAuthState,
  createGitHubPkceChallenge,
  readGitHubOAuthState,
  signGitHubOAuthState,
} from "@/integrations/github-app/oauth-state.js"
export {
  GitHubProjectConfigRequestError,
  inspectGitHubProjectConfig,
} from "@/integrations/github-app/project-config.js"
export {
  GitHubRepositoryRequestError,
  listGitHubInstallationRepositories,
} from "@/integrations/github-app/repositories.js"
export {
  decryptGitHubToken,
  encryptGitHubToken,
  exchangeGitHubAuthorizationCode,
  fetchGitHubUser,
  getGitHubUserAccessToken,
  saveGitHubUserConnection,
} from "@/integrations/github-app/user-connection.js"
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
} from "@/integrations/github-app/workspaces.js"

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
