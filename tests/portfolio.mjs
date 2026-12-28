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
    assert.deepEqual(errors, [])
    console.log(width + 'px passed')
    await page.close()
  }
} finally {
  await browser?.close()
  await server.stop()
}

