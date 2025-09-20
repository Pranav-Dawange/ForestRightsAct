import { test, expect } from "@playwright/test"

test.describe("Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("should display dashboard title", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /FRA Atlas Dashboard/i })).toBeVisible()
  })

  test("should display KPI cards", async ({ page }) => {
    await expect(page.getByText("Claims Processed")).toBeVisible()
    await expect(page.getByText("Conflicts Detected")).toBeVisible()
    await expect(page.getByText("Villages Mapped")).toBeVisible()
    await expect(page.getByText("AI Processing")).toBeVisible()
  })

  test("should have accessible navigation", async ({ page }) => {
    const nav = page.getByRole("navigation")
    await expect(nav).toBeVisible()

    await expect(page.getByRole("link", { name: /Dashboard/i })).toBeVisible()
    await expect(page.getByRole("link", { name: /Interactive Map/i })).toBeVisible()
    await expect(page.getByRole("link", { name: /Upload/i })).toBeVisible()
    await expect(page.getByRole("link", { name: /Reports/i })).toBeVisible()
  })

  test("should support keyboard navigation", async ({ page }) => {
    await page.keyboard.press("Tab")
    await expect(page.locator(":focus")).toBeVisible()
  })

  test("should toggle theme", async ({ page }) => {
    const themeToggle = page.getByRole("button", { name: /toggle theme/i })
    await expect(themeToggle).toBeVisible()

    await themeToggle.click()
    await expect(page.locator("html")).toHaveClass(/dark/)
  })

  test("should switch languages", async ({ page }) => {
    const languageSwitcher = page.getByRole("button", { name: /language/i })
    await expect(languageSwitcher).toBeVisible()

    await languageSwitcher.click()
    await page.getByRole("menuitem", { name: /हिंदी/i }).click()

    await expect(page.getByText(/एफआरए एटलास डैशबोर्ड/i)).toBeVisible()
  })
})
