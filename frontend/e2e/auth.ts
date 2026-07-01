import { test as base, expect, type Page } from '@playwright/test'

const API_URL = 'http://127.0.0.1:8000/api'
const CREDENTIALS = { email: 'admin@church.local', password: 'password' }

let cachedToken: string | null = null

async function getToken(): Promise<string> {
  if (cachedToken) return cachedToken
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(CREDENTIALS),
  })
  if (!res.ok) throw new Error(`Auth failed: ${res.status} — is the Docker backend running on :8000?`)
  cachedToken = (await res.json()).token
  return cachedToken
}

/** Extended test fixture: every test gets a page with localStorage token pre-set. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const token = await getToken()
    await page.addInitScript((t) => {
      localStorage.setItem('church_portal_token', t)
    }, token)
    await use(page)
  },
})

export { expect }
