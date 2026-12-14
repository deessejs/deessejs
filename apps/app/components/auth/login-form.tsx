"use client"

import { client } from "@/lib/client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "@tanstack/react-form"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Separator } from "@workspace/ui/components/separator"
import { safeRedirect } from "@workspace/utils/safe-redirect"
import { OAuthButtons } from "@/components/auth/oauth-buttons"
import { Field, PasswordField } from "@/components/auth/field"
import { loginSchema } from "@/components/auth/schemas"

export function LoginForm({
	redirectTo = "/home",
	continueOAuthFlow = false,
}: { redirectTo?: string; continueOAuthFlow?: boolean } = {}) {
	const router = useRouter()

	const form = useForm({
		defaultValues: {
			email: "",
			password: "",
		},
		validators: {
			onSubmit: loginSchema,
		},
		onSubmit: async ({ value }) => {
			// The page already passed `redirectTo` through `safeRedirect`,
			// but the workspace Oxlint rule
			// (`.oxlintrc.json`) flags any
			// `router.push` whose target originates from a
			// search-param-adjacent flow. Re-running the helper
			// here is idempotent and keeps the call site
			// self-contained.
			const target = safeRedirect(redirectTo, "/home")
			const { error } = await client.auth.signIn.email(
				value,
				continueOAuthFlow ? undefined : { onSuccess: () => router.push(target) },
			)
			if (error) {
				toast.error(error.message ?? "Invalid credentials")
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
				<form.Field name="email">
					{(field) => (
						<Field
							field={field}
							label="Email"
							type="email"
							autoComplete="email"
							autoFocus
						/>
					)}
				</form.Field>

				<form.Field name="password">
					{(field) => (
						<PasswordField
							field={field}
							label="Password"
							autoComplete="current-password"
							labelAside={
								<Link
									href="/forgot-password"
									className="text-sm text-primary underline-offset-4 hover:underline"
								>
									Forgot password?
								</Link>
							}
						/>
					)}
				</form.Field>

				<div className="flex items-center gap-2">
					<Checkbox id="remember" name="remember" />
					<label htmlFor="remember" className="text-sm font-normal">
						Remember me
					</label>
				</div>

				<form.Subscribe
					selector={(state) => [state.canSubmit, state.isSubmitting] as const}
				>
					{([canSubmit, isSubmitting]) => (
						<Button
							type="submit"
							disabled={!canSubmit}
							aria-busy={isSubmitting}
						>
							{isSubmitting ? "Signing in…" : "Sign in"}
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

			<OAuthButtons
				{...(continueOAuthFlow
					? { continueOAuthFlow }
					: { callbackURL: redirectTo })}
			/>

			{!continueOAuthFlow && (
				<p className="text-center text-sm text-muted-foreground">
					Don&apos;t have an account?{" "}
					<Link
						href="/signup"
						className="text-primary underline-offset-4 hover:underline"
					>
						Sign up
					</Link>
				</p>
			)}
		</div>
	)
}
