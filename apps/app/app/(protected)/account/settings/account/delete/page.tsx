"use client"

import { client } from "@/lib/client"
import { safeRedirect } from "@workspace/utils/safe-redirect"
import { SettingsShell } from "@/components/settings"
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog"

export default function DeleteAccountPage() {
  return (
    <SettingsShell
      title="Delete account"
      description="Permanently remove your account and all associated data."
    >
      <DeleteAccountDialog
        onDelete={() =>
          client.auth.deleteUser({ callbackURL: safeRedirect("/login") })
        }
      />
    </SettingsShell>
  )
}
