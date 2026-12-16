// Optional visual checks use a new browser profile and a network-disabled page.
const fs = require('node:fs')
const path = require('node:path')
module.exports = async function runPreview(check, software = false) {
  fs.mkdirSync(path.join(__dirname, 'review'), { recursive: true })
  const { chromium } = require('playwright')
  const channel = process.env.BAY_BROWSER || (process.platform === 'win32' ? 'msedge' : 'chromium')
  if (!['msedge', 'chrome', 'chromium'].includes(channel)) {
    throw new Error('BAY_BROWSER must be msedge, chrome, or chromium')
  }
  const browser = await chromium.launch({
    ...(channel === 'chromium' ? {} : { channel }),
    headless: true,
    args: ['--no-first-run', '--disable-background-networking', '--disable-default-apps', '--disable-sync',
      ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    page.setDefaultNavigationTimeout(100000)
    page.on('console', msg => console.log(msg.text().slice(0, 3000)))
    page.on('pageerror', error => console.error(error))
    await page.context().setOffline(true)
    await page.context().route(/^https?:/, route => route.abort())
    await check(page)
  } finally {
    await browser.close()
  }
}
if (require.main === module) {
  module.exports(async page => {
    const ok = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
    if (!ok) throw new Error('WebGL 2 is unavailable')
    console.log('WebGL 2 available')
  })
}
