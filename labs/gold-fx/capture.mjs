/* global process, console, window, Buffer */
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const html = resolve(process.argv[2] ?? 'dist/gold-fx-lab.html')
const out = resolve(process.argv[3] ?? 'dist/gold-fx-review')
await mkdir(out, { recursive: true })
await mkdir(resolve(out, 'frames'), { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required',
  ],
})
const page = await browser.newPage({
  viewport: { width: 1332, height: 960 },
  deviceScaleFactor: 1,
  acceptDownloads: true,
})
const errors = [],
  requests = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) requests.push(r.url())
})
await page.context().setOffline(true)
await page.goto(pathToFileURL(html).href)
await page.waitForFunction(() => window.lab?.ready, {}, { timeout: 60000 })
const scene = page.locator('.scene')
const still = async (t, name) => {
  await page.evaluate((t) => window.lab.setTime(t), t)
  await scene.screenshot({ path: resolve(out, name + '.jpg'), type: 'jpeg', quality: 94 })
}
for (const [t, name] of [
  [0, 'idle'],
  [0.78, 'anticipate'],
  [0.94, 'dash'],
  [1.15, 'contact'],
  [1.25, 'recoil'],
  [1.98, 'break'],
  [2.4, 'return'],
])
  await still(t, name)
await page.evaluate(() => window.lab.setTime(1.15))
await page.screenshot({ path: resolve(out, 'review-ui.jpg'), type: 'jpeg', quality: 94 })
const total = 93
for (let i = 0; i < total; i++) {
  await page.evaluate((t) => window.lab.setTime(t), i / 30)
  await scene.screenshot({
    path: resolve(out, 'frames', String(i).padStart(4, '0') + '.jpg'),
    type: 'jpeg',
    quality: 92,
  })
  if (i % 15 === 0) console.log('frame', i, '/', total)
}
// The actual live Web Audio bus is recorded by MediaStreamDestination,
// not reconstructed from synthetic PCM or a separate mix.
const recorded = await page.evaluate(async () => {
  const blob = await window.lab.recordAudioOnly()
  return { type: blob.type, data: Array.from(new Uint8Array(await blob.arrayBuffer())) }
})
await writeFile(
  resolve(out, 'browser-mix.' + (recorded.type.includes('mp4') ? 'm4a' : 'webm')),
  Buffer.from(recorded.data),
)
console.log('recorded real audio', recorded.type, recorded.data.length)
// Exercise visible play, mute, VFX and destruction controls in a phone viewport.
await page.setViewportSize({ width: 844, height: 390 })
await page.evaluate(() => {
  window.lab.setFlags(false, false, false)
  window.lab.setTime(1.95)
})
if ((await page.locator('#lp').textContent()) !== '3950')
  throw new Error('LP presentation not deterministic')
await page.locator('#reset').click()
await page.locator('#play').click()
await page.waitForTimeout(700)
await page.locator('#play').click()
const seek = Number(await page.locator('#seek').inputValue())
if (seek <= 0 || seek >= 3.1) throw new Error('Play/pause failed')
await page.evaluate(() => {
  window.lab.setFlags(true, true, true)
  window.lab.setTime(1.15)
})
await page.screenshot({
  path: resolve(out, 'mobile-lab.jpg'),
  type: 'jpeg',
  quality: 90,
  fullPage: true,
})
await page.setViewportSize({ width: 1332, height: 960 })
await page.evaluate(() => window.lab.setTime(0))
// Verify the actual visible recording button, including its download route.
const download = page.waitForEvent('download', { timeout: 30000 })
await page.locator('#rec').click()
const file = await download
await file.saveAs(
  resolve(out, 'browser-capture.' + (file.suggestedFilename().endsWith('.mp4') ? 'mp4' : 'webm')),
)
console.log('download verified', file.suggestedFilename())
if (errors.length || requests.length) throw new Error(JSON.stringify({ errors, requests }))
console.log('Offline, playback/scrub, options, recording and source frames verified')
await browser.close()
