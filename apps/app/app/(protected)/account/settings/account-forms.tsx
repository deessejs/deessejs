"use client"

import { client } from "@/lib/client"
import { safeRedirect } from "@workspace/utils/safe-redirect"
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog"
import { EmailForm } from "@/components/settings/email-form"
import { PasswordForm } from "@/components/settings/password-form"

export function EmailFormContainer() {
  return (
    <EmailForm
      onSend={(email) =>
        client.auth.sendVerificationEmail({
          email,
          callbackURL: safeRedirect("/verify-email"),
        })
      }
    />
  )
}

export function PasswordFormContainer() {
  return (
    <PasswordForm
      onChangePassword={(input) => client.auth.changePassword(input)}
    />
  )
}

export function DeleteAccountDialogContainer() {
  return (
    <DeleteAccountDialog
      onDelete={() =>
        // Validate even though the literal is hardcoded: defense-in-depth.
        client.auth.deleteUser({ callbackURL: safeRedirect("/login") })
      }
    />
  )
}
