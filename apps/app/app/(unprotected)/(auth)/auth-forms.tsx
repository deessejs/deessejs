"use client"

import { Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { useDeviceClaim } from "@/hooks/use-device-flow"
import { useOAuthConsentRequest } from "@/hooks/use-oauth-consent-request"
import { DeviceForm } from "@/components/auth/device-form"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"
import { LoginForm } from "@/components/auth/login-form"
import { OAuthButtons } from "@/components/auth/oauth-buttons"
import { OAuthConsentForm } from "@/components/auth/oauth-consent-form"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { SignupForm } from "@/components/auth/signup-form"
import { VerifyEmailView } from "@/components/auth/verify-email-view"
import { safeRedirect } from "@workspace/utils/safe-redirect"

/** The social sign-in buttons, wired to the browser client. */
export function OAuthButtonsContainer({
  callbackURL = "/home",
  continueOAuthFlow = false,
}: {
  callbackURL?: string
  continueOAuthFlow?: boolean
}) {
  return (
    <OAuthButtons
      onSignIn={(provider) => {
        // Validate callbackURL to defeat open-redirect via protocol-relative URLs
        // (//evil.com) and backslash bypass (/\\evil.com). See CVE-2025-27143.
        const safeCallback = continueOAuthFlow ? undefined : safeRedirect(callbackURL)
        // better-auth handles the post-signIn.social redirect to callbackURL by default; no redirectPlugin() is wired.
        return client.auth.signIn.social({
          provider,
          ...(safeCallback ? { callbackURL: safeCallback } : {}),
        })
      }}
    />
  )
}

export function LoginFormContainer({
  redirectTo = "/home",
  continueOAuthFlow = false,
}: { redirectTo?: string; continueOAuthFlow?: boolean } = {}) {
  const router = useRouter()
  return (
    <LoginForm
      continueOAuthFlow={continueOAuthFlow}
      onSignIn={(value) => {
        // The page already passed `redirectTo` through `safeRedirect`,
        // but the workspace Oxlint rule (`.oxlintrc.json`) flags any
        // `router.push` whose target originates from a search-param-adjacent
        // flow. Re-running the helper here is idempotent and keeps the call
        // site self-contained.
        const target = safeRedirect(redirectTo, "/home")
        return client.auth.signIn.email(
          value,
          continueOAuthFlow ? undefined : { onSuccess: () => router.push(target) }
        )
      }}
      socialButtons={
        <OAuthButtonsContainer
          {...(continueOAuthFlow
            ? { continueOAuthFlow }
            : { callbackURL: redirectTo })}
        />
      }
    />
  )
}

export function SignupFormContainer({
  redirectTo = "/home",
}: { redirectTo?: string } = {}) {
  const router = useRouter()
  return (
    <SignupForm
      redirectTo={redirectTo}
      onSignUp={(value) =>
        client.auth.signUp.email(
          {
            email: value.email,
            password: value.password,
            name: value.name,
          },
          {
            callbackURL: redirectTo,
            onSuccess: () => {
              const params = new URLSearchParams({ email: value.email })
              if (redirectTo !== "/home") params.set("redirectTo", redirectTo)
              router.push(`/verify-email?${params.toString()}`)
            },
          }
        )
      }
      socialButtons={<OAuthButtonsContainer callbackURL={redirectTo} />}
    />
  )
}

export function ForgotPasswordFormContainer() {
  return (
    <ForgotPasswordForm
      onRequestReset={(email) =>
        client.auth.requestPasswordReset({
          email,
          redirectTo: "/reset-password",
        })
      }
    />
  )
}

export function ResetPasswordFormContainer({ token }: { token: string }) {
  return (
    <ResetPasswordForm
      onReset={(newPassword, onSuccess) =>
        client.auth.resetPassword(
          { newPassword },
          { query: { token }, onSuccess }
        )
      }
    />
  )
}

export function VerifyEmailViewContainer() {
  return (
    <VerifyEmailView
      onResend={(input) => client.auth.sendVerificationEmail(input)}
    />
  )
}

export function OAuthConsentFormContainer() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">
          Verifying the connection request…
        </p>
      }
    >
      <OAuthConsentRequestContent />
    </Suspense>
  )
}

function OAuthConsentRequestContent() {
  const searchParams = useSearchParams()
  const view = useOAuthConsentRequest(searchParams.toString())
  return (
    <OAuthConsentForm
      view={view}
      onDecide={(accept) => client.auth.oauth2.consent({ accept })}
    />
  )
}

export function DeviceFormContainer({ userCode }: { userCode: string | null }) {
  const claim = useDeviceClaim(userCode)
  return (
    <DeviceForm
      userCode={userCode}
      status={claim.status}
      isLoading={claim.isLoading}
      isError={claim.isError}
      errorMessage={claim.error?.message ?? ""}
      approving={claim.approve.isPending}
      denying={claim.deny.isPending}
      onApprove={() =>
        claim.approve.mutate(undefined, {
          onSuccess: () =>
            toast.success(
              "Device approved. You can close this tab and return to your terminal.",
            ),
          onError: (err: Error) => toast.error(err.message),
        })
      }
      onDeny={() =>
        claim.deny.mutate(undefined, {
          onSuccess: () => toast.success("Device request denied."),
          onError: (err: Error) => toast.error(err.message),
        })
      }
    />
  )
}
