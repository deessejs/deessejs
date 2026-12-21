import { redirect } from "next/navigation"

import { AuthContainer } from "@/components/auth"
import { DeviceFormClient } from "@/app/(unprotected)/(auth)/device/client"
import { userCodeSchema } from "@/components/auth/schemas"
import { getServerSession } from "@/lib/admin-auth"

/**
 * Device authorization verification page.
 *
 * The CLI's `deesse auth login` opens the browser to this
 * page with the issued `user_code` in the query string. The
 * page is reachable without a session (a fresh CLI user may
 * have never signed in to the web app), and the device flow
 * is itself a sign-in flow — the user lands here, signs in
 * via the existing flow, claims the code, approves or denies.
 *
 * A user who lands here while anonymous used to see the
 * Approve/Deny buttons immediately. Clicking Approve hit
 * Better Auth's `POST /device/approve` which requires a
 * session (HTTP 401 `unauthorized` otherwise). The CLI's
 * polling loop never knew — the device code stayed pending,
 * the user thought they had approved, and the CLI timed out
 * or surfaced `unknown user`. This Server Component now
 * gates the page on a valid session BEFORE rendering the
 * form. An anonymous visitor is redirected to
 * `/login?redirect=/device?user_code=<code>` so the
 * `user_code` round-trips back into the URL after sign-in.
 *
 * This page is a thin Server Component:
 *   1. Read `searchParams.user_code` (Next 16 async prop).
 *   2. Validate the shape with `userCodeSchema`. An invalid
 *      or missing code is treated the same as an expired
 *      code: the user sees the same "Expired" panel as for a
 *      legitimately-expired device-code record. There is no
 *      point telling an unauthenticated visitor that the URL
 *      was bad — they cannot act on the information.
 *   3. Read the session through the app-owned auth HTTP client. If null,
 *      `redirect("/login?redirect=...")` so the user signs in
 *      first, then comes back with the `user_code` intact.
 *      The redirect is server-side so the Approve/Deny
 *      buttons never flash for an anonymous user.
 *   4. Render the DeviceForm component, which owns the
 *      4-state machine (TanStack Query: useQuery for the read
 *      of `authClient.device(...)`, useMutation for approve /
 *      deny).
 *
 * The page is added to the (unprotected) (auth) sub-group
 * alongside login, signup, forgot-password, reset-password,
 * and verify-email. It inherits the centered single-column
 * `AuthContainer` layout from `(auth)/layout.tsx`.
 *
 * This page does NOT gate on `emailVerified`.
 * The verification gate that protects `/home` and `/account/settings`
 * (`packages/core/src/auth/index.ts` `emailVerification` block, where
 * `sendOnSignUp: true` and `sendOnSignIn: true` are both set
 * explicitly) is unchanged; the
 * device page is not a protected prefix.
 */
export default async function Page({
  searchParams,
}: {
  // The page reads exactly one query param, `user_code`. The
  // Next.js type for searchParams is a generic Record; we
  // narrow it here to the precise shape the page accepts, so
  // future readers see the contract without having to read
  // the body. The runtime shape is still string | string[] |
  // undefined (a query string can appear twice); the
  // userCodeSchema.safeParse below handles all three cases.
  searchParams: Promise<{ user_code: string | string[] | undefined }>
}) {
  const params = await searchParams
  const rawCode = Array.isArray(params.user_code)
    ? params.user_code[0]
    : params.user_code
  const parsed = userCodeSchema.safeParse(rawCode)

  // Narrow the type: when `success` is true, `data` is a string
  // (the validated user_code). When false, we render the
  // "Expired" panel and never hand a value to DeviceForm.
  const userCode = parsed.success ? parsed.data : null

  // Gate on session before rendering the form. `getServerSession`
  // reads either the session cookie (from the web sign-in) or the
  // Bearer header (which `bearer()` plugin enables) — the
  // CLI's `fetchUserIdentity` uses the latter path; this
  // page uses the cookie path because the user is in a
  // browser. An anonymous visitor is bounced to /login with
  // the user_code round-tripped via the `redirect` query so
  // the post-login navigation lands back on /device?user_code=
  // unchanged. The redirect is server-side (not a client-side
  // useEffect) so the Approve/Deny buttons never flash for a
  // user who shouldn't see them.
  const session = await getServerSession()
  if (!session?.user && userCode) {
    const returnPath = `/device?user_code=${encodeURIComponent(userCode)}`
    redirect(`/login?redirect=${encodeURIComponent(returnPath)}`)
  }

  return (
    <AuthContainer.Root>
      <AuthContainer.Header
        title="Authorize your device"
        description="The DeesseJS CLI is requesting permission to act on your behalf. Approve to continue, or deny to cancel."
      />
      <AuthContainer.Content>
        <DeviceFormClient userCode={userCode} />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
