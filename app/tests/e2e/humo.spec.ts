import { expect, test } from '@playwright/test'

// Humo: la página abre a 360 px, en español, y sin sesión cae en el acceso.
test('abre la página y muestra el acceso', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/acceso$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Iniciar sesión')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByText(/crear cuenta/i)).toHaveCount(0)

  // ES / EN cambia todo el texto (RN-34)
  await page.getByRole('button', { name: 'Inglés' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Log in')

  // Sin scroll horizontal a 360 px (DESIGN.md §10)
  const anchoScroll = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(anchoScroll).toBeLessThanOrEqual(360)
})
