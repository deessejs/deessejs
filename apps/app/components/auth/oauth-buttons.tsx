"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { GoogleIcon } from "@/components/auth/icons/google-icon"
import { GitHubIcon } from "@/components/auth/icons/github-icon"
import type { AuthResult } from "@/components/auth/auth-result"

export function OAuthButtons({
  onSignIn,
}: {
  onSignIn: (provider: "google" | "github") => Promise<AuthResult>
}) {
  const [loading, setLoading] = useState<string | null>(null)

  async function handleOAuth(provider: "google" | "github") {
    setLoading(provider)
    const { error } = await onSignIn(provider)
    setLoading(null)

    if (error) {
      toast.error(error.message ?? "Authentication failed")
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        type="button"
        className="w-full"
        onClick={() => handleOAuth("google")}
        disabled={!!loading}
        aria-busy={loading === "google"}
      >
        <GoogleIcon />
        {loading === "google" ? "Redirecting…" : "Continue with Google"}
      </Button>
      <Button
        variant="outline"
        type="button"
        className="w-full"
        onClick={() => handleOAuth("github")}
        disabled={!!loading}
        aria-busy={loading === "github"}
      >
        <GitHubIcon />
        {loading === "github" ? "Redirecting…" : "Continue with GitHub"}
      </Button>
    </div>
  )
}
