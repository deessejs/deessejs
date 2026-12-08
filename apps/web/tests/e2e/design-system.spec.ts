import { expect, test } from "@playwright/test"

const pages = [
  ["/design-system", "Visual design system"],
  ["/design-system/foundations", "Foundations"],
  ["/design-system/foundations/color", "Color"],
  ["/design-system/foundations/typography", "Typography"],
  ["/design-system/foundations/spacing-and-layout", "Spacing and layout"],
  ["/design-system/foundations/borders-and-surfaces", "Borders and surfaces"],
  ["/design-system/components", "Components"],
  ["/design-system/components/badges", "Badges"],
  ["/design-system/components/controls", "Controls"],
  ["/design-system/components/navigation", "Navigation"],
  ["/design-system/components/cards", "Cards"],
  ["/design-system/patterns", "Patterns"],
  ["/design-system/patterns/pricing", "Pricing"],
  ["/design-system/patterns/product-menu", "Product menu"],
  ["/design-system/patterns/template-catalogue", "Template catalogue"],
  [
    "/design-system/patterns/application-type-multiselect",
    "Application-type multi-select",
  ],
] as const

test.describe("public visual design system", () => {
  test("navigates through every public reference page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto("/design-system")

    for (const [path, title] of pages) {
      await page.locator("aside").locator(`a[href="${path}"]`).click()
      await page.waitForURL(`**${path}`)
      await expect(
        page.getByRole("heading", { level: 1, name: title })
      ).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${path.replaceAll("/", "\\/")}$`)
      )
    }
  })

  test("exposes the reference in desktop and mobile public navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/")
    const desktopNav = page
      .locator("header")
      .getByRole("navigation", { name: "Primary" })
    await desktopNav.getByRole("button", { name: "Resources" }).click()
    await desktopNav.getByRole("link", { name: "Design system" }).click()
    await expect(page).toHaveURL(/\/design-system$/)
    await expect(
      page.getByRole("heading", { level: 1, name: "Visual design system" })
    ).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/")
    await page.getByRole("button", { name: "Open navigation menu" }).click()
    const mobileNav = page.getByRole("navigation", { name: "Primary mobile" })
    await mobileNav
      .getByRole("button", { name: "Explore", exact: true })
      .click()
    await mobileNav.getByRole("link", { name: "Design system" }).click()
    await expect(page).toHaveURL(/\/design-system$/)
  })

  test("renders shared control states with labels and keyboard focus", async ({
    page,
  }) => {
    await page.goto("/design-system/components/controls")

    const primaryButton = page.getByRole("button", { name: "Create project" })
    await primaryButton.focus()
    await page.keyboard.press("Tab")
    await page.keyboard.press("Shift+Tab")
    await expect(primaryButton).toBeFocused()
    await expect
      .poll(() =>
        primaryButton.evaluate((element) => getComputedStyle(element).boxShadow)
      )
      .not.toBe("none")

    await expect(
      page.getByRole("button", { name: "Invite member" })
    ).toBeDisabled()
    await expect(
      page.getByRole("checkbox", { name: "Receive product updates" })
    ).toBeChecked()
    await expect(page.getByLabel("Work email")).toHaveAttribute(
      "aria-invalid",
      "true"
    )

    const select = page.getByRole("combobox", { name: "Project type" })
    await select.click()
    await expect(
      page.getByRole("option", { name: "SaaS product" })
    ).toBeVisible()
    await page.getByRole("option", { name: "API or backend" }).click()
    await expect(select).toContainText("API or backend")
  })

  test("supports zero and multiple selections with the existing checkbox menu", async ({
    page,
  }) => {
    await page.goto("/design-system/patterns/application-type-multiselect")

    const trigger = page.getByRole("button", {
      name: "What are you building? No project types selected",
    })
    await expect(trigger).toHaveAttribute("aria-invalid", "true")
    await trigger.press("Enter")
    const saas = page.getByRole("menuitemcheckbox", { name: "SaaS product" })
    await expect(saas).toBeVisible()
    await saas.click()
    await expect(saas).toHaveAttribute("aria-checked", "true")
    await expect(trigger).toContainText("SaaS product")
    await expect(trigger).toHaveAttribute("aria-invalid", "false")

    const api = page.getByRole("menuitemcheckbox", { name: "API or backend" })
    await api.click()
    await expect(api).toHaveAttribute("aria-checked", "true")
    await expect(trigger).toContainText("API or backend")
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    await page.getByRole("button", { name: "Clear selections" }).click()
    await expect(trigger).toHaveAttribute("aria-invalid", "true")
  })

  test("keeps pricing comparison and imageless acceptance target visible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/design-system/patterns/pricing")
    await expect(page.getByRole("table")).toBeVisible()
    await expect(
      page.getByText("Enterprise", { exact: true }).first()
    ).toBeVisible()
    const pageWidth = await page.evaluate(
      () => document.documentElement.scrollWidth
    )
    expect(pageWidth).toBeLessThanOrEqual(390)

    await page.goto("/design-system/patterns/template-catalogue")
    const noMediaDetail = page.getByTestId("template-no-media-detail")
    await expect(noMediaDetail).toBeVisible()
    await expect(noMediaDetail.locator("img")).toHaveCount(0)
    await expect(
      noMediaDetail.locator("[data-testid='template-preview']")
    ).toHaveCount(0)
    const catalogueWidth = await page.evaluate(
      () => document.documentElement.scrollWidth
    )
    expect(catalogueWidth).toBeLessThanOrEqual(390)
  })
})
