/**
 * P1 e2e suite — sidebar filter + cross-page navigation.
 *
 *   P1-7 — sidebar filter toggling changes URL + aria-current.
 *   P1-11 — /templates is reachable from header/footer links.
 */
import { expect, test } from "@playwright/test"

import { templatesHeading } from "./helpers/selectors.js"

test.describe("P1 /templates navigation", () => {
  test("P1-11: /templates is reachable from the site nav", async ({ page }) => {
    await page.goto("/")

    // The site header has a "Templates" link in the footer.
    // We assert at least one anchor pointing to /templates
    // exists in the document.
    const templatesLinks = page.locator('a[href="/templates"]')
    await expect(templatesLinks.first()).toBeVisible()

    // Follow the link and verify navigation succeeds.
    await templatesLinks.first().click()
    await page.waitForURL("**/templates")
    await expect(templatesHeading(page)).toBeVisible()
  })

  test("Products navigation keeps Templates and Ecosystem on desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/")

    const primaryNav = page.getByRole("navigation", { name: "Primary" })
    await primaryNav.getByRole("button", { name: "Products" }).click()

    await expect(
      primaryNav.getByText("Templates", { exact: true })
    ).toBeVisible()
    await expect(
      primaryNav.getByText("Ecosystem", { exact: true })
    ).toBeVisible()
    await expect(
      primaryNav.getByRole("link", { name: "Browse templates" })
    ).toBeVisible()
    await expect(primaryNav.getByRole("link", { name: "Errors" })).toBeVisible()
    await expect(primaryNav.getByRole("link", { name: "FP" })).toBeVisible()
    await expect(primaryNav.getByRole("link", { name: "DRPC" })).toHaveCount(0)
    await expect(primaryNav.getByRole("link", { name: "Collections" })).toHaveCount(0)
    await expect(primaryNav.getByText("Coming soon").first()).toBeVisible()
    await expect(primaryNav.getByRole("link", { name: "UI" })).toHaveCount(0)
    await expect(primaryNav.getByRole("link", { name: "Admin" })).toHaveCount(0)

    await primaryNav.getByRole("button", { name: "Resources" }).click()
    await expect(page.getByText("Learn", { exact: true })).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Docs", exact: true })
    ).toBeVisible()
    await expect(
      primaryNav.getByRole("link", { name: "Enterprise", exact: true })
    ).toBeVisible()
    await expect(
      primaryNav.getByRole("link", { name: "Pricing", exact: true })
    ).toBeVisible()
  })

  test("Products navigation keeps Templates and Ecosystem on mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/")
    await page.getByRole("button", { name: "Open navigation menu" }).click()

    const mobileNav = page.getByRole("navigation", { name: "Primary mobile" })
    await mobileNav
      .getByRole("button", { name: "Templates", exact: true })
      .click()
    await expect(
      mobileNav.getByRole("link", { name: "Browse templates" })
    ).toBeVisible()
    await expect(mobileNav.getByRole("link", { name: "Blocks" })).toBeVisible()
    await expect(mobileNav.getByRole("link", { name: "CLI" })).toBeVisible()

    await mobileNav
      .getByRole("button", { name: "Ecosystem", exact: true })
      .click()
    await expect(mobileNav.getByRole("link", { name: "Errors" })).toBeVisible()
    await expect(mobileNav.getByRole("link", { name: "FP" })).toBeVisible()
    await expect(mobileNav.getByRole("link", { name: "DRPC" })).toHaveCount(0)
    await expect(mobileNav.getByRole("link", { name: "Collections" })).toHaveCount(0)
    await expect(mobileNav.getByText("Coming soon")).toHaveCount(2)
    await expect(mobileNav.getByRole("link", { name: "UI" })).toHaveCount(0)
    await expect(mobileNav.getByRole("link", { name: "Admin" })).toHaveCount(0)

    await mobileNav.getByRole("button", { name: "Learn", exact: true }).click()
    await expect(mobileNav.getByRole("link", { name: "Docs" })).toBeVisible()
    await expect(mobileNav.getByRole("link", { name: "Blog" })).toBeVisible()
    await expect(
      mobileNav.getByRole("link", { name: "Enterprise" })
    ).toBeVisible()
    await expect(mobileNav.getByRole("link", { name: "Pricing" })).toBeVisible()
  })

  test("P1-7: sidebar filter toggling changes URL and re-renders the grid", async ({
    page,
  }) => {
    await page.goto("/templates")

    // The sidebar Type group has at least one entry. Find the
    // first checkbox link / anchor and click it.
    const sidebar = page.getByTestId("templates-sidebar-type")
    const firstLink = sidebar.getByRole("link").first()
    await expect(firstLink).toBeVisible()

    // Capture the link's href so we can assert the URL change.
    const href = await firstLink.getAttribute("href")
    expect(href).toMatch(/\?type=/)

    await firstLink.click()
    await page.waitForURL((url) => url.searchParams.has("type"))

    // After the filter click, aria-current=page should be on
    // the clicked link (the sidebar marks the active state).
    await expect(page.locator('a[aria-current="page"]').first()).toBeVisible()

    // The catalog heading remains (the page didn't navigate
    // away from /templates).
    await expect(templatesHeading(page)).toBeVisible()
  })
})
