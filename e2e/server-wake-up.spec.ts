import { expect, test } from '@playwright/test'

test('explains the wait while a sleeping server boots', async ({ page }) => {
  const user = { id: 'player-1', email: 'player@tla.local', name: 'Marco Bianchi', role: 'player', onboardingCompleted: true }
  // Like a stopped Fly machine: every API request waits for one shared boot.
  let boot: Promise<void> | undefined
  const waitForBoot = () => (boot ??= new Promise((resolve) => setTimeout(resolve, 4_500)))

  await page.route('**/api/**', async (route) => {
    await waitForBoot()
    await route.fulfill({ json: { values: [], page: 0, perPage: 100, total: 0 } })
  })
  await page.route('**/api/auth/login', async (route) => {
    await waitForBoot()
    await route.fulfill({ json: { user, token: 'player-token' } })
  })
  await page.route('**/api/auth/me', async (route) => route.fulfill({ json: { user, impersonator: null } }))
  await page.route('**/api/requests', async (route) => route.fulfill({ json: [] }))
  await page.route('**/api/organizations', async (route) => route.fulfill({ json: [] }))
  await page.route('**/api/notifications/unread-count', async (route) => route.fulfill({ json: { count: 0 } }))
  await page.route('**/api/players/me', async (route) => route.fulfill({ json: null }))

  await page.goto('/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByPlaceholder('Inserisci la password').fill('e2e-player-pass')
  await page.getByRole('button', { name: 'Accedi' }).click()

  const notice = page.getByRole('status').filter({ hasText: 'Stiamo risvegliando il server' })
  await expect(notice).toBeVisible({ timeout: 4_000 })
  await expect(notice).toContainText('In attesa da')

  await page.waitForURL(/dashboard/)
  await expect(notice).toHaveCount(0)
})
