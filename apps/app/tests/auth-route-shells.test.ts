import { readFileSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
import { isValidElement, type ReactElement, type ReactNode } from "react"
import { fileURLToPath } from "node:url"
import { AuthContainer } from "@/components/auth"
import AcceptInvitationPage from "@/app/(unprotected)/(auth)/accept-invitation/[invitation_id]/page"
import { AcceptInvitationClient } from "@/app/(unprotected)/(auth)/accept-invitation/[invitation_id]/client"
import ForgotPasswordPage from "@/app/(unprotected)/(auth)/forgot-password/page"
import LoginPage from "@/app/(unprotected)/(auth)/login/page"
import ResetPasswordPage from "@/app/(unprotected)/(auth)/reset-password/page"
import SignupPage from "@/app/(unprotected)/(auth)/signup/page"
import {
  ForgotPasswordFormContainer,
  LoginFormContainer,
  ResetPasswordFormContainer,
  SignupFormContainer,
} from "@/app/(unprotected)/(auth)/client"

const authContainerMock = vi.hoisted(() => () => {
  const Root = ({ children }: { children?: ReactNode }) => children
  const Header = () => null
  const Content = ({ children }: { children?: ReactNode }) => children
  return { AuthContainer: { Root, Header, Content } }
})
vi.mock("@/components/auth", authContainerMock)
vi.mock("@/components/auth/container", authContainerMock)
vi.mock("@/app/(unprotected)/(auth)/client", () => ({
  LoginFormContainer: () => null,
  SignupFormContainer: () => null,
  ForgotPasswordFormContainer: () => null,
  ResetPasswordFormContainer: () => null,
}))
vi.mock(
  "@/app/(unprotected)/(auth)/accept-invitation/[invitation_id]/client",
  () => ({
    AcceptInvitationClient: () => null,
  })
)

function sourceOf(relativePath: string): string {
  return readFileSync(
    fileURLToPath(new URL(relativePath, import.meta.url)),
    "utf8"
  )
}

function elementsOf(node: ReactNode): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf)
  if (!isValidElement<{ children?: ReactNode }>(node)) return []
  return [node, ...elementsOf(node.props.children)]
}

function elementOf(
  root: ReactNode,
  type: unknown
): ReactElement<Record<string, unknown>> {
  const found = elementsOf(root).find((element) => element.type === type)
  expect(found, "the expected client element is rendered").toBeDefined()
  return found as ReactElement<Record<string, unknown>>
}

const authPages = [
  "../app/(unprotected)/(auth)/accept-invitation/[invitation_id]/page.tsx",
  "../app/(unprotected)/(auth)/forgot-password/page.tsx",
  "../app/(unprotected)/(auth)/login/page.tsx",
  "../app/(unprotected)/(auth)/reset-password/page.tsx",
  "../app/(unprotected)/(auth)/signup/page.tsx",
]

const settingsPages = [
  "../app/(protected)/account/settings/account/delete/page.tsx",
  "../app/(protected)/account/settings/connections/page.tsx",
  "../app/(protected)/account/settings/profile/page.tsx",
  "../app/(protected)/account/settings/sessions/page.tsx",
  "../app/(protected)/organizations/page.tsx",
]

describe("moved auth route shells", () => {
  it.each([...authPages, ...settingsPages])(
    "%s is a native server page, not a client module",
    (path) => {
      expect(sourceOf(path).trimStart().startsWith('"use client"')).toBe(false)
    }
  )

  it.each([...settingsPages])(
    "%s renders its interactive part through a route-local client",
    (path) => {
      // The route-local client sits beside the page; the source alias is the only
      // specifier form the app accepts for an internal module.
      const routeDirectory = path.replace(/^\.\.\//, "").replace(/\/page\.tsx$/, "")
      expect(sourceOf(path)).toContain(`from "@/${routeDirectory}/client"`)
    }
  )

  it("renders login with the safe redirect fallback and keeps a hostile target out", async () => {
    const element = await LoginPage({
      searchParams: Promise.resolve({ redirect: "//evil.example" }),
    })
    expect(element.type).toBe(AuthContainer.Root)
    expect(elementOf(element, LoginFormContainer).props.redirectTo).toBe(
      "/home"
    )
  })

  it("passes a same-origin login redirect through unchanged", async () => {
    const element = await LoginPage({
      searchParams: Promise.resolve({ redirect: "/admin/home" }),
    })
    expect(elementOf(element, LoginFormContainer).props.redirectTo).toBe(
      "/admin/home"
    )
  })

  it("renders signup with the same safe redirect handling", async () => {
    const element = await SignupPage({
      searchParams: Promise.resolve({ redirect: "//evil.example" }),
    })
    expect(elementOf(element, SignupFormContainer).props.redirectTo).toBe(
      "/home"
    )
  })

  it("renders forgot password with its form", () => {
    const element = ForgotPasswordPage()
    expect(element.type).toBe(AuthContainer.Root)
    elementOf(element, ForgotPasswordFormContainer)
  })

  it("passes the reset token to its form", async () => {
    const element = await ResetPasswordPage({
      searchParams: Promise.resolve({ token: "reset-token" }),
    })
    expect(elementOf(element, ResetPasswordFormContainer).props.token).toBe(
      "reset-token"
    )
  })

  it("passes the invitation id to the accept-invitation client", async () => {
    const element = await AcceptInvitationPage({
      params: Promise.resolve({ invitation_id: "inv-123" }),
    })
    expect(elementOf(element, AcceptInvitationClient).props.invitationId).toBe(
      "inv-123"
    )
  })
})
