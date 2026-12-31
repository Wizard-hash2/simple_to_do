import { followLink } from './verify-emulator.mjs'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

assert.equal(process.env.GCLOUD_PROJECT, 'demo-ruralai')
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
const config = JSON.parse(await readFile('vercel.json', 'utf8'))
const headers = Object.fromEntries(config.headers[0].headers.map((h) => [h.key, h.value]))
headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace(
  "connect-src 'self'",
  "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080",
)
const options = {
  mode: 'emulator',
  logLevel: 'error',
  build: { outDir: 'test-results/site' },
  preview: { host: '127.0.0.1', headers },
}
await build(options)
const server = await preview(options)
const origin = server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  const errors = []
  async function open(width) {
    const page = await browser.newPage({ viewport: { width, height: 844 } })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource'))
        errors.push(msg.text())
    })
    await page.goto(origin + 'lists/private?list=private')
    await page.waitForURL(origin + 'login')
    await page.getByText('Welcome back').waitFor()
    return page
  }
  async function capture(page, name) {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    )
    await page.evaluate(async () => {
      await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
    })
    await page.screenshot({ path: 'test-results/' + name + '.png', fullPage: true })
  }
  async function headingVerify(page) {
    await page.getByRole('heading', { name: 'Verify your email' }).waitFor()
    assert.equal(await page.getByRole('navigation').count(), 0)
  }
  const password = crypto.randomUUID()
  const a = await open(1440)
  const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => button(a, name).click()
  const see = (text) => a.getByText(text, { exact: true }).first().waitFor()
  async function auth(page, email, register = false, secret = password) {
    if (register) await button(page, 'Create account').click()
    await page.getByLabel('Email address').fill(email)
    await page.locator('#password').fill(secret)
    await button(page, register ? 'Create account' : 'Sign in').click()
  }
  const first = 'alex-' + crypto.randomUUID() + '@example.com'
  await capture(a, 'login')
  await click('Sign in')
  await see('Enter both your email and password.')
  await auth(a, 'bad..address@mail', true)
  await see('Enter a valid email address.')
  await a.getByLabel('Email address').fill(first)
  await a.locator('#password').fill(password)
  await click('Create account')
  await headingVerify(a)
  await a.getByText(/Verification email sent/).waitFor()
  await click('Sign out')
  await see('Welcome back')
  await auth(a, first)
  await headingVerify(a)
  assert(await a.getByRole('button', { name: /Resend in/ }).isDisabled())
  await click('Check verification')
  await a.getByText(/Email not verified yet/).waitFor()
  await click('Switch to dark mode')
  await capture(a, 'verify-dark')
  await a.reload()
  await headingVerify(a)
  assert(await a.getByRole('button', { name: /Resend in/ }).isDisabled())
  await button(a, 'Switch to light mode').waitFor()
  await followLink(first)
  await click('Check verification')

  await see('Create your first list')
  await click('New list')
  await capture(a, 'dialog-dark')
  await a.keyboard.press('Escape')
  await click('New list')
  await a.getByLabel('List name').fill('Planning')
  await click('Create list')
  await click('Rename list')
  await a.getByLabel('List name').fill('Project Development')
  await click('Save changes')
  await see('Project Development')
  async function add(title) {
    await a.getByLabel('New task').fill(title)
    await click('Add')
    await see(title)
  }
  await add('Project requirements')
  await click('Edit task: Project requirements')
  await a.getByLabel('Task text').fill('Review project requirements')
  await click('Save changes')
  await see('Review project requirements')
  await add('Configure development environment')
  await add('Test application security')
  const check = a.getByRole('checkbox', { name: 'Review project requirements' })
  await a.getByText('Review project requirements', { exact: true }).click()
  await a.getByRole('checkbox', { checked: true }).waitFor()
  await a.getByRole('button', { name: 'Project Development 2 open' }).waitFor()
  await a.reload()
  await check.waitFor({ state: 'attached' })
  assert.equal(await check.isChecked(), true)
  await click('New list')
  await a.getByLabel('List name').fill('Clinical Research')
  await click('Create list')
  await see('No tasks yet')
  await add('Review clinical guidelines')
  await button(a, 'Project Development 2 open').click()
  assert.equal(await a.getByText('Review clinical guidelines').count(), 0)
  await capture(a, 'workspace-dark')
  await click('Switch to light mode')
  await capture(a, 'workspace')
  await a.getByText('Review project requirements', { exact: true }).click()
  await a.getByRole('button', { name: 'Project Development 3 open' }).waitFor()
  await click('Delete task: Test application security')
  await click('Delete task')
  await a.getByRole('button', { name: 'Project Development 2 open' }).waitFor()
  await click('Delete list')
  await click('Cancel')
  await see('Configure development environment')
  const b = await open(390)
  await capture(b, 'mobile-login')
  await b.emulateMedia({ colorScheme: 'dark' })
  await button(b, 'Switch to light mode').waitFor()
  const second = 'blair-' + crypto.randomUUID() + '@example.com'
  await b.route(
    '**/accounts:sendOobCode*',
    (route) =>
      route.fulfill({ status: 400, json: { error: { message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } } }),
    { times: 1 },
  )
  await auth(b, second, true)
  await headingVerify(b)
  await b.getByRole('alert').waitFor()
  await b.clock.install()
  await b.clock.fastForward(62000)
  await button(b, 'Resend verification email').click()
  await b.getByText(/Verification email sent/).waitFor()
  await followLink(second)
  await button(b, 'Check verification').click()
  await b.getByText('Create your first list').waitFor()
  assert.equal(await b.getByText('Project Development').count(), 0)
  await button(b, 'Show lists').click()
  await button(b, 'Sign out').click()
  await b.getByText('Welcome back').waitFor()
  await auth(b, first)
  await b.getByText('Configure development environment').waitFor()
  await capture(b, 'mobile-dark')
  await button(b, 'Switch to light mode').click()
  await capture(b, 'mobile-workspace')
  await b.setViewportSize({ width: 320, height: 650 })
  await b.getByLabel('New task').fill('x'.repeat(500))
  await button(b, 'Add').click()
  await b.getByText('x'.repeat(500), { exact: true }).waitFor()
  await capture(b, 'small-screen')
  await button(b, 'Delete task: ' + 'x'.repeat(500)).click()
  await button(b, 'Delete task').click()
  await b.getByText('x'.repeat(500), { exact: true }).waitFor({ state: 'detached' })
  await b.setViewportSize({ width: 390, height: 844 })
  await button(b, 'Show lists').click()
  await capture(b, 'mobile-drawer')
  await button(b, 'Close lists').click()
  await b.setViewportSize({ width: 768, height: 1024 })
  await capture(b, 'tablet')
  await click('Delete list')
  await button(a.getByRole('dialog'), 'Delete list').click()
  await see('Review clinical guidelines')
  await click('Sign out')
  await see('Welcome back')
  await a.reload()
  await see('Welcome back')
  await auth(a, first, false, crypto.randomUUID())
  await see('Incorrect email or password. Please try again.')
  await auth(a, first, true)
  await see('This email is already registered. Sign in instead.')
  assert.deepEqual(errors, [])
  console.log(
    'Firebase emulator browser tests passed: auth, refresh, list/task CRUD, counts, isolation, second context, responsive layouts.',
  )
} finally {
  await browser?.close()
  await server.close()
}
