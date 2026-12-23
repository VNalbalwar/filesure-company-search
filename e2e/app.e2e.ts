import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const WHITE = 'rgb(255, 255, 255)'
const MARK = 'rgb(240, 226, 244)'

const box = (page: Page) => page.getByRole('searchbox', { name: 'Search companies' })
const rows = (page: Page) => page.locator('main ul li[id]') // a result row's id is its company number
const count = (page: Page) => page.getByRole('status').filter({ hasText: /match|compan/ }).first()
const state = (page: Page) => page.getByRole('combobox', { name: 'State' })
const status = (page: Page) => page.getByRole('combobox', { name: 'Status' })
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

async function open(page: Page, url = '/') {
  await page.goto(url)
  await expect(box(page)).toBeEnabled() // disabled until the page is ready
}

test('search puts the right company first', async ({ page }) => {
  await open(page)
  for (const [query, number] of [
    ['kaveriya electricals ltd', 'U52577TN2024PLC110412'],
    ['Everline Foods', 'U91543WB1991PTC100411'], // a former name
    ['Nilgrica Textiles', 'U21877DL1996PLC154115'], // a spelling mistake
    ['u52469 tn 2007 ptc-116303', 'U52469TN2007PTC116303'], // a messy number
  ]) {
    await box(page).fill(query)
    await expect(rows(page).first(), query).toHaveAttribute('id', number)
  }
})

test('filters hide results, say so, and can be cleared', async ({ page }) => {
  await open(page, '/?q=devgiri')
  await state(page).selectOption('Tamil Nadu')
  await expect(count(page)).toHaveText('4 matches, 28 hidden by filters.')
  await button(page, 'Clear filters').click()
  await expect(count(page)).toHaveText('32 matches')
  await expect(state(page)).toBeFocused()

  // everything hidden
  await box(page).fill('Everline Foods')
  await status(page).selectOption('Strike Off')
  await expect(page.getByText('1 match is hidden by your filters.')).toBeVisible()
  await button(page, 'Clear filters').click()
  await expect(rows(page)).toHaveCount(1)
})

test('a refresh restores the query and filters, without new history entries', async ({ page }) => {
  await open(page)
  const entries = await page.evaluate(() => history.length)
  await box(page).pressSequentially('devgiri')
  await state(page).selectOption('Tamil Nadu')
  await status(page).selectOption('Active')
  await expect(page).toHaveURL(/\?q=devgiri&state=Tamil\+Nadu&status=Active$/)
  expect(await page.evaluate(() => history.length)).toBe(entries)

  await page.reload()
  await expect(box(page)).toHaveValue('devgiri')
  await expect(state(page)).toHaveValue('Tamil Nadu')
  await expect(status(page)).toHaveValue('Active')
  await expect(rows(page)).toHaveCount(2)
})

test('Jump to it goes to the renamed company and marks it', async ({ page }) => {
  await open(page, '/?q=devgiri+chemicals')
  const renamed = page.locator('#U79601GJ1996PLC163431')

  // only a jump marks a row: clicking one does nothing
  await renamed.getByRole('heading').click()
  await expect(renamed).toHaveCSS('background-color', WHITE)

  await button(page, 'Jump to it').click()
  await expect(renamed).toBeFocused()
  await expect(renamed).toBeInViewport()
  await expect(renamed).toHaveCSS('background-color', MARK)

  await box(page).focus()
  await expect(renamed).toHaveCSS('background-color', WHITE)
})

test('copy succeeds, and the message goes after 1.5 seconds', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, '/?q=104110')
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 60_000) // time now moves only when we say

  await button(page, /^Copy company number/).click()
  await expect(page.getByText('Copied', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('U41667KA1994PTC104110')

  await page.clock.runFor(1400)
  await expect(page.getByText('Copied', { exact: true })).toBeVisible()
  await page.clock.runFor(200)
  await expect(page.getByText('Copied', { exact: true })).toBeHidden()
})

test('copy fails, and the message stays for 3 seconds', async ({ page }) => {
  await open(page, '/?q=104110')
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'))
  })
  await page.clock.install()
  await page.clock.pauseAt(Date.now() + 60_000)

  await button(page, /^Copy company number/).click()
  const message = page.getByText('Select the number to copy it')
  await expect(message).toBeVisible()
  await page.clock.runFor(2900)
  await expect(message).toBeVisible()
  await page.clock.runFor(200)
  await expect(message).toBeHidden()
})

test('works with the keyboard alone', async ({ page }) => {
  await open(page)
  const press = async (...keys: string[]) => {
    for (const key of keys) await page.keyboard.press(key)
  }

  await press('Tab')
  await expect(box(page)).toBeFocused()
  await press('Tab', 'Tab', 'Tab', 'Tab') // state, status, example 1, example 2
  await expect(button(page, /Everline Foods/)).toBeFocused()
  await press('Enter')
  await expect(box(page)).toHaveValue('Everline Foods')
  await expect(box(page)).toBeFocused()
  await press('Escape')
  await expect(box(page)).toHaveValue('')

  await page.keyboard.type('devgiri chemicals')
  await press('Tab', 'Tab') // clear button, state
  await expect(state(page)).toBeFocused()
  await press('Tab', 'Tab') // status, Jump to it
  await expect(button(page, 'Jump to it')).toBeFocused()
  await expect(button(page, 'Jump to it')).toHaveCSS('outline-style', 'solid')
  await press('Enter')
  await expect(page.locator('#U79601GJ1996PLC163431')).toBeFocused()
  await press('Tab')
  await expect(button(page, 'Copy company number U79601GJ1996PLC163431')).toBeFocused()

  // the last "Show more" removes itself, so focus moves to the first new row
  await box(page).fill('devgiri')
  await button(page, 'Show more').focus()
  await press('Enter')
  await expect(rows(page)).toHaveCount(32)
  await expect(rows(page).nth(20)).toBeFocused()
})

for (const [name, url, shows] of [
  ['first visit', '/', 'Try one of these'],
  ['results', '/?q=devgiri+chemicals', '6 matches'],
  ['no match', '/?q=Reliance+Industries', 'No company matches'],
]) {
  test(`no accessibility violations: ${name}`, async ({ page }) => {
    await open(page, url)
    await expect(page.getByText(shows)).toBeVisible()
    await page.waitForTimeout(500) // let fades finish, or contrast is read half way
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target).join(' | ')})`)).toEqual([])
  })
}
