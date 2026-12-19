// Startup measurement (not a test). Median of N cold loads of the preview: time until Home's primary action
// is visible, script bytes fetched, and JS heap after load. Local server, no network throttling, headless
// Chromium — relative before/after numbers only, not a field metric. THROTTLE_KBPS (with THROTTLE_RTT_MS,
// default 40) applies DevTools network emulation so transfer size shows up in the timing.
import { chromium } from 'playwright-core'
const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const runs = Number(process.argv[2] ?? 5)
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--disable-gpu'] })
const rows = []
for (let i = 0; i < runs; i++) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const page = await context.newPage()
  if (process.env.THROTTLE_KBPS) {
    const cdp = await context.newCDPSession(page)
    const bps = Number(process.env.THROTTLE_KBPS) * 1024 / 8
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: Number(process.env.THROTTLE_RTT_MS ?? 40), downloadThroughput: bps, uploadThroughput: bps })
  }
  const t0 = Date.now()
  await page.goto(url, { waitUntil: 'commit' })
  await page.getByRole('button', { name: /Start Expedition/ }).waitFor({ timeout: 60000 })
  const home = Date.now() - t0
  const m = await page.evaluate(() => ({
    scripts: performance.getEntriesByType('resource').filter((r) => r.initiatorType === 'script' || r.name.endsWith('.js')).reduce((a, r) => a + (r.decodedBodySize || 0), 0),
    heap: performance.memory ? performance.memory.usedJSHeapSize : 0,
    dcl: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),
  }))
  rows.push({ home, ...m })
  await context.close()
}
await browser.close()
const med = (k) => rows.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(rows.length / 2)]
console.log(JSON.stringify({ runs, throttleKbps: Number(process.env.THROTTLE_KBPS ?? 0), homeVisibleMs: med('home'), domContentLoadedMs: med('dcl'), scriptBytes: med('scripts'), heapBytes: med('heap'), all: rows.map((r) => r.home) }))
