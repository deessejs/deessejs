"use client"

import { useState } from "react"
import Link from "next/link"
import { useForm } from "@tanstack/react-form"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { PasswordField } from "@/components/auth/field"
import { resetPasswordSchema } from "@/components/auth/schemas"
import type { AuthResult } from "@/components/auth/auth-result"

export function ResetPasswordForm({
  onReset,
}: {
  onReset: (newPassword: string, onSuccess: () => void) => Promise<AuthResult>
}) {
  const [done, setDone] = useState(false)

  const form = useForm({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: resetPasswordSchema,
    },
    onSubmit: async ({ value }) => {
      const { error } = await onReset(value.password, () => {
        setDone(true)
      })
      if (error) {
        toast.error(error.message ?? "Could not reset password")
      }
    },
  })

  if (done) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
        <p className="font-medium">Password updated</p>
        <p>Your password has been reset. You can now log in.</p>
        <Link
          href="/login"
          className="text-primary underline-offset-4 hover:underline"
        >
          Back to login
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
        noValidate
        className="flex flex-col gap-4"
      >
        <form.Field name="password">
          {(field) => (
            <PasswordField
              field={field}
              label="New password"
              autoComplete="new-password"
            />
          )}
        </form.Field>

        <form.Field name="confirmPassword">
          {(field) => (
            <PasswordField
              field={field}
              label="Confirm password"
              autoComplete="new-password"
            />
          )}
        </form.Field>

        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting] as const}
        >
          {([canSubmit, isSubmitting]) => (
            <Button
              type="submit"
              disabled={!canSubmit}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Resetting…" : "Reset password"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  )
}
