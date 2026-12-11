export const CONSENT_SCOPE_DESCRIPTIONS: Record<string, string> = {
  openid: "Confirm your DeesseJS account identity.",
  profile: "Share basic profile details with this app.",
  offline_access: "Keep the connection active between visits.",
  "templates:read": "Read the public DeesseJS template catalog.",
  "organizations:read":
    "Read the organizations you belong to and your current role in each.",
}

export function safeHttpsUrl(value: string | undefined) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === "https:" && !url.username && !url.password
      ? url.toString()
      : undefined
  } catch {
    return undefined
  }
}
