import { test, expect } from '@playwright/test'

test.describe('guest browsing', () => {
  test('home page renders the hero and featured cabins', async ({ page }) => {
    await page.goto('/')

    await expect(
      page.getByRole('heading', { level: 1 }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: /explore/i }).first(),
    ).toBeVisible()

    const featured = page.locator('a[href^="/cabins/"]')
    await expect(featured.first()).toBeVisible()
  })

  test('cabins page lists cabins and filters by capacity', async ({ page }) => {
    await page.goto('/cabins')

    const cards = page.locator('a[href^="/cabins/"]')
    await expect(cards.first()).toBeVisible()
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThan(0)

    await page.getByRole('link', { name: '8+' }).click()
    await expect(page).toHaveURL(/capacity=8/)

    // The list streams inside a Suspense boundary, so wait for the update.
    await expect(cards.first()).toBeVisible()
    await page.waitForTimeout(500)
    const filteredCount = await cards.count()
    expect(filteredCount).toBeGreaterThan(0)
    expect(filteredCount).toBeLessThan(initialCount)
  })

  test('cabin detail shows the reservation panel and date picker', async ({
    page,
  }) => {
    await page.goto('/cabins')
    await page.locator('a[href^="/cabins/"]').first().click()

    await expect(page).toHaveURL(/\/cabins\/\d+$/)
    await expect(page.locator('.rdp-root').first()).toBeVisible()
    await expect(
      page.getByText(/sign in to reserve|登录/).first(),
    ).toBeVisible()
  })

  test('unknown cabin shows the not found page', async ({ page }) => {
    await page.goto('/cabins/99999')

    await expect(
      page.getByText(/not found|不存在|找不到/i).first(),
    ).toBeVisible()
  })

  test('login page renders the credential form', async ({ page }) => {
    await page.goto('/login')

    await expect(page.locator('input[type="email"]').first()).toBeVisible()
    await expect(page.locator('input[type="password"]').first()).toBeVisible()
  })

  test('guest area redirects anonymous visitors to login', async ({ page }) => {
    await page.goto('/account/reservations')

    await expect(page).toHaveURL(/\/login/)
  })

  test('language switcher toggles between zh and en', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('lang', 'zh')
    await page.getByRole('button', { name: 'EN' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.getByRole('button', { name: '中文' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh')
  })
})

test.describe('admin API protection', () => {
  test('rejects unauthenticated admin requests', async ({ request }) => {
    const response = await request.get('/api/admin/bookings')
    expect(response.status()).toBe(401)
  })

  test('rejects admin requests with a forged bearer token', async ({
    request,
  }) => {
    const response = await request.get('/api/admin/cabins', {
      headers: { Authorization: 'Bearer forged-token' },
    })
    expect(response.status()).toBe(401)
  })

  test('health endpoint responds', async ({ request }) => {
    const response = await request.get('/api/health')
    expect(response.status()).toBe(200)
  })
})
