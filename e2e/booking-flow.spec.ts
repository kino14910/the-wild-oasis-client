import { test, expect, type Page } from '@playwright/test'

// These flows need a real Supabase project. Provide TEST_USER_EMAIL /
// TEST_USER_PASSWORD (and the Supabase env vars) to run them; otherwise they
// are skipped.
const email = process.env.TEST_USER_EMAIL
const password = process.env.TEST_USER_PASSWORD
const configured = Boolean(email && password)

test.describe('authenticated guest booking flow', () => {
  test.skip(!configured, 'TEST_USER_EMAIL / TEST_USER_PASSWORD not set')

  async function signIn(page: Page) {
    await page.goto('/login')
    await page.locator('input[type="email"]').first().fill(email!)
    await page.locator('input[type="password"]').first().fill(password!)
    await page.getByRole('button', { name: /sign in/i }).first().click()
    await expect(page).toHaveURL(/\/account\/reservations/)
  }

  test('reserves a cabin and cancels the reservation', async ({ page }) => {
    await signIn(page)

    await page.goto('/cabins')
    await page.locator('a[href^="/cabins/"]').first().click()

    // Select the first two enabled days in the date picker.
    const dayButtons = page.locator(
      '.rdp-day:not([disabled]) button, .rdp-day button:not([disabled])',
    )
    await dayButtons.nth(0).click()
    await dayButtons.nth(1).click()

    await page.getByRole('button', { name: /reserve now/i }).click()

    await expect(page).toHaveURL(/\/cabins\/thankyou/)

    await page.goto('/account/reservations')
    const reservation = page.locator('a[href^="/account/reservations/"]').first()
    await expect(reservation).toBeVisible()

    await reservation.click()
    await page.getByRole('button', { name: /cancel reservation/i }).click()
    await page
      .getByRole('button', { name: /yes, cancel reservation/i })
      .click()

    await expect(page.getByText(/cancelled/i).first()).toBeVisible()
  })
})

test.describe('admin API role enforcement', () => {
  test.skip(!configured, 'TEST_USER_EMAIL / TEST_USER_PASSWORD not set')

  test('guest session cannot call admin endpoints', async ({ page, request }) => {
    await page.goto('/login')
    await page.locator('input[type="email"]').first().fill(email!)
    await page.locator('input[type="password"]').first().fill(password!)
    await page.getByRole('button', { name: /sign in/i }).first().click()
    await expect(page).toHaveURL(/\/account\/reservations/)

    const response = await request.get('/api/admin/bookings')
    expect(response.status()).toBe(403)
  })
})
