"use client"

import Link from "next/link"
import { useForm } from "@tanstack/react-form"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { Separator } from "@workspace/ui/components/separator"
import type { ReactNode } from "react"
import type { AuthResult } from "@/components/auth/auth-result"
import { Field, PasswordField } from "@/components/auth/field"
import { PasswordStrength } from "@/components/auth/password-strength"
import { signupSchema } from "@/components/auth/schemas"

export function SignupForm({
  redirectTo = "/home",
  onSignUp,
  socialButtons,
}: {
  redirectTo?: string
  onSignUp: (value: {
    name: string
    email: string
    password: string
    confirmPassword: string
  }) => Promise<AuthResult>
  socialButtons: ReactNode
}) {
  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    // TanStack Form v1+ gates `canSubmit` on `isTouched`, which stays
    // false until the user clicks submit at least once. With a submit
    // handler on the button (`disabled={!canSubmit}`), the first
    // click is a no-op: the button never fires, the form never
    // submits, `isTouched` never flips, and the user sees nothing
    // happen. `canSubmitWhenInvalid: true` opts the button out of
    // the touched gate. Validation still runs on submit and
    // surfaces field errors via `field.state.meta.errors` when the
    // input is invalid.
    canSubmitWhenInvalid: true,
    validators: {
      onSubmit: signupSchema,
    },
    onSubmit: async ({ value }) => {
      const { error } = await onSignUp(value)
      if (error) {
        toast.error(error.message ?? "Could not create account")
      }
    },
  })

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
        <form.Field name="name">
          {(field) => (
            <Field field={field} label="Name" autoComplete="name" autoFocus />
          )}
        </form.Field>

        <form.Field name="email">
          {(field) => (
            <Field
              field={field}
              label="Email"
              type="email"
              autoComplete="email"
            />
          )}
        </form.Field>

        <form.Field name="password">
          {(field) => (
            <PasswordField
              field={field}
              label="Password"
              autoComplete="new-password"
            >
              {(value) => <PasswordStrength password={value} />}
            </PasswordField>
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

        <p className="text-xs text-muted-foreground">
          By creating an account, you agree to our{" "}
          <Link
            href="/terms"
            className="text-primary underline-offset-4 hover:underline"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="text-primary underline-offset-4 hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </p>

        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting] as const}
        >
          {([canSubmit, isSubmitting]) => (
            <Button
              type="submit"
              disabled={!canSubmit}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Creating account…" : "Create account"}
            </Button>
          )}
        </form.Subscribe>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <Separator className="w-full" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      {socialButtons}

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/login?redirect=${encodeURIComponent(redirectTo)}`}
          className="text-primary underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}
