import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preview} from 'astro'
import {chromium} from 'playwright-core'

const server = await preview({server: {host: '127.0.0.1', port: 4371}})
let browser
try {
  browser = await chromium.launch({channel: 'chrome'})
  for (const width of [1440, 820, 390, 320]) {
    const reduced = width === 320
    const page = await browser.newPage({
      viewport: {width, height: width === 1440 ? 900 : 844},
      reducedMotion: reduced ? 'reduce' : 'no-preference'
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('http://127.0.0.1:' + server.port)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(900)
    await page.waitForFunction(() => document.querySelector('.stage img').naturalWidth > 0)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.locator('.controls button').last().click()
    assert.equal(await page.locator('#count').textContent(), '02')

    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[download]').first().click()
    ])
    assert(readFileSync(await file.path()).equals(readFileSync('public/Arbaj_Resume.pdf')))

    const end = await page.locator('.signal').evaluate(el =>
      scrollY + el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2 - innerHeight * .36 + 10)
    for (const position of [end * .5, end, 0]) {
      await page.evaluate(top => scrollTo({top, behavior: 'instant'}), position)
      if (position === end) await page.waitForFunction(() => getComputedStyle(document.querySelector('.signal')).opacity === '1', null, {timeout:5000})
      if (position === 0) await page.waitForFunction(() => getComputedStyle(document.querySelector('.stage')).opacity === '1', null, {timeout:5000})
      const [car, signal] = await page.evaluate(() =>
        ['.stage', '.signal'].map(sel => Number(getComputedStyle(document.querySelector(sel)).opacity)))
      if (position === end || reduced) assert.equal(signal, 1)
      if (position === end && !reduced) assert.equal(car, 0)
      if (position === 0 || reduced) assert.equal(car, 1)
    }

    if (width <= 800) await page.locator('#menu').click()
    await page.locator('nav a[href="#experience"]').click()
    await page.waitForFunction(() => Math.abs(document.querySelector('#experience').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 3)
    await page.locator('#skills').evaluate(el => el.scrollIntoView({behavior:'instant'}))
    await page.waitForSelector('#skills.ready')
    if (reduced) assert.equal(await page.locator('.hardware canvas').count(), 0)
    await page.locator('.module button').nth(3).click()
    assert.equal(await page.locator('#part-name').textContent(), 'Test interface')
    assert.equal(await page.locator('.nodes button').nth(3).getAttribute('aria-pressed'), 'true')
    if (width === 390 || width === 1440) await checkContact(page, width === 1440)
    assert.deepEqual(errors, [])
    console.log(width + 'px passed')
    await page.close()
  }
} finally {
  await browser?.close()
  await server.stop()
}

// Intercept all form requests so tests never email the portfolio owner.
async function checkContact(page, includeTimeout) {
  const form = page.locator('.message-form')
  const recipient = await form.getAttribute('data-recipient')
  let mode
  let calls = 0
  await page.route('https://formsubmit.co/**', async route => {
    calls++
    const request = route.request()
    assert.equal(request.url(), 'https://formsubmit.co/ajax/' + recipient)
    assert.equal(request.method(), 'POST')
    assert.equal(request.postDataJSON().message, 'Test message')
    if (mode === 'timeout') return
    if (mode === 'redirect') return route.fulfill({ status: 302, headers: { location: '/thanks' } })
    const responses = {
      activation: { success: 'false', message: 'Please activate your form' },
      error: { success: 'false' },
      success: { success: 'true' }
    }
    await route.fulfill({ json: responses[mode], headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  const url = page.url()
  for (const [field, value] of Object.entries({
    name: 'Test', email: 'test@example.com', subject: 'Enquiry', message: 'Test message'
  })) await form.locator('[name=' + field + ']').fill(value)
  const cases = ['activation', 'error', 'redirect', ...(includeTimeout ? ['timeout'] : []), 'success']
  for (mode of cases) {
    await form.locator('.submit').click()
    await page.waitForFunction(() => !document.querySelector('.message-form .submit').disabled, null, { timeout: 11000 })
    assert.equal(page.url(), url)
    const message = await form.locator('[role=status]').innerText()
    if (mode === 'activation') assert.match(message, /activation/)
    if (mode === 'timeout') assert.match(message, /too long/)
    if (mode === 'success') assert.match(message, /submitted/)
    assert.equal(await form.locator('textarea').inputValue(), mode === 'success' ? '' : 'Test message')
    assert.equal(await form.locator('.draft').isVisible(), mode !== 'success')
  }
  assert.equal(calls, cases.length)
}
