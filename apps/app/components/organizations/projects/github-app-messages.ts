export const GITHUB_APP_RESULT_MESSAGES: Record<string, string> = {
  connected: "The GitHub App is connected to this organization.",
  accountConnected: "GitHub account connected. Continue by installing the app.",
  cancelled: "GitHub installation was cancelled.",
  reauthenticate:
    "Your session expired. Sign in and start the installation again.",
  githubAccountRequired: "Connect a GitHub account before installing the app.",
  oauthDenied: "GitHub account authorization was cancelled.",
  oauthError: "GitHub account authorization could not be completed. Try again.",
  notConfigured:
    "GitHub App credentials are not configured on this environment.",
  installationNotAccessible:
    "This GitHub account cannot access the selected installation.",
  installationCheckFailed:
    "GitHub could not verify this installation. Try again in a moment.",
  error: "GitHub installation could not be completed. Try again.",
}
