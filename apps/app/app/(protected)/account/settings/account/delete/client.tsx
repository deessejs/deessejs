"use client"

import { client } from "@/lib/client"
import { safeRedirect } from "@workspace/utils/safe-redirect"
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog"

export function DeleteAccountClient() {
  return (
    <DeleteAccountDialog
      onDelete={() =>
        client.auth.deleteUser({ callbackURL: safeRedirect("/login") })
      }
    />
  )
}
