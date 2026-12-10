import { mkdir } from "node:fs/promises"

import { expect, test } from "@playwright/test"

async function seedCookieConsent(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "cookie_consent",
      JSON.stringify({
        state: {
          consent: { functional: true, analytics: false, marketing: false },
          hasDecided: true,
          version: 1,
        },
        version: 0,
      })
    )
  })
}

async function hideNextDevBadge(page: import("@playwright/test").Page) {
  await page.evaluate(() => document.querySelector("nextjs-portal")?.remove())
}

test.describe("design skill pilot: button specimen", () => {
  test("renders dark desktop and mobile with shared keyboard focus", async (
    { page },
    testInfo
  ) => {
    const screenshotDir = testInfo.outputPath("screenshots")
    await mkdir(screenshotDir, { recursive: true })
    await seedCookieConsent(page)
    await page.emulateMedia({ colorScheme: "dark" })
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto("/design-system/components/button")

    const focusButton = page.getByRole("button", {
      name: "Tab to inspect focus",
      exact: true,
    })
    await focusButton.focus()
    await expect(focusButton).toBeFocused()
    await expect
      .poll(() =>
        focusButton.evaluate((element) => getComputedStyle(element).boxShadow)
      )
      .not.toBe("none")
    await hideNextDevBadge(page)
    await page.locator("article").screenshot({
      path: `${screenshotDir}/button-dark-desktop-focus.png`,
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/design-system/components/button")
    await hideNextDevBadge(page)
    await page.screenshot({
      path: `${screenshotDir}/button-dark-mobile.png`,
      fullPage: true,
    })
  })
})

test.describe("design skill pilot: application type selector", () => {
  test("covers invalid, open, selected, clear, and Escape focus states", async (
    { page },
    testInfo
  ) => {
    const screenshotDir = testInfo.outputPath("screenshots")
    await mkdir(screenshotDir, { recursive: true })
    await seedCookieConsent(page)
    await page.emulateMedia({ colorScheme: "dark" })
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto("/design-system/patterns/application-type-multiselect")

    const trigger = page.locator("#reference-project-types-trigger")
    await expect(trigger).toHaveAttribute("aria-invalid", "true")
    await trigger.press("Enter")
    const saas = page.getByRole("menuitemcheckbox", { name: "SaaS product" })
    const api = page.getByRole("menuitemcheckbox", { name: "API or backend" })
    await expect(saas).toBeVisible()
    await hideNextDevBadge(page)
    await page.locator("article").screenshot({
      path: `${screenshotDir}/multiselect-dark-desktop-open.png`,
    })

    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    await trigger.press("Enter")
    await saas.click()
    await expect(saas).toHaveAttribute("aria-checked", "true")
    await api.click()
    await expect(api).toHaveAttribute("aria-checked", "true")
    await expect(trigger).toContainText("SaaS product")
    await expect(trigger).toContainText("API or backend")
    await expect(trigger).toHaveAttribute("aria-invalid", "false")

    await page.setViewportSize({ width: 390, height: 844 })
    await hideNextDevBadge(page)
    await page.screenshot({
      path: `${screenshotDir}/multiselect-dark-mobile-selected.png`,
      fullPage: true,
    })
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    await page.getByRole("button", { name: "Clear selections" }).click()
    await expect(trigger).toHaveAttribute("aria-invalid", "true")
  })
})
