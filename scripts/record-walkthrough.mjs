import { chromium } from 'playwright'
import { mkdirSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const appUrl = process.env.RECORDING_APP_URL || 'https://doc-hub-gamma.vercel.app'
const ownerEmail = process.env.RECORDING_OWNER_EMAIL
const ownerPassword = process.env.RECORDING_OWNER_PASSWORD
const collaboratorEmail = process.env.RECORDING_COLLABORATOR_EMAIL
const collaboratorPassword = process.env.RECORDING_COLLABORATOR_PASSWORD
const collaboratorRole = process.env.RECORDING_SHARE_ROLE || 'editor'
const pauseMultiplier = Number(process.env.RECORDING_PAUSE_MULTIPLIER || 2)
const projectRoot = resolve(import.meta.dirname, '..')
const recordingsDir = join(projectRoot, 'recordings')

if (!ownerEmail || !ownerPassword || !collaboratorEmail || !collaboratorPassword) {
  throw new Error('Set RECORDING_OWNER_EMAIL, RECORDING_OWNER_PASSWORD, RECORDING_COLLABORATOR_EMAIL, and RECORDING_COLLABORATOR_PASSWORD before recording. Use dedicated demo accounts.')
}
if (!['viewer', 'editor'].includes(collaboratorRole)) throw new Error('RECORDING_SHARE_ROLE must be viewer or editor.')

mkdirSync(recordingsDir, { recursive: true })
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const baseName = `dochub-walkthrough-${stamp}`
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: recordingsDir, size: { width: 1440, height: 900 } },
})
const page = await context.newPage()

const pause = (ms = 900) => page.waitForTimeout(Math.round(ms * pauseMultiplier))
const visible = (name) => page.getByRole('button', { name, exact: true })

async function signIn(email, password) {
  await page.goto(appUrl, { waitUntil: 'networkidle' })
  if (await page.getByRole('heading', { name: 'Welcome back' }).isVisible().catch(() => false)) {
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill(password)
    await pause(700)
    await visible('Sign in').click()
  }
  await page.getByRole('heading', { name: 'All documents' }).waitFor({ state: 'visible', timeout: 20000 })
  await pause(1200)
}

async function createAndFormatDocument() {
  const createButton = visible('New document')
  await createButton.click()
  await pause(1200)
  const title = page.getByLabel('Document title')
  await title.fill('DocHub walkthrough')
  await pause(900)
  const editor = page.locator('.ProseMirror')
  await editor.click()
  await visible('Heading 1').click()
  await editor.type('DocHub walkthrough')
  await page.keyboard.press('Enter')
  await editor.type('A calm, focused place for collaborative work.')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Highlights: ')
  await page.keyboard.press('Control+b')
  await page.keyboard.type('bold')
  await page.keyboard.press('Control+b')
  await page.keyboard.type(', ')
  await page.keyboard.press('Control+i')
  await page.keyboard.type('italic')
  await page.keyboard.press('Control+i')
  await page.keyboard.type(', and ')
  await page.keyboard.press('Control+u')
  await page.keyboard.type('underlined')
  await page.keyboard.press('Control+u')
  await page.keyboard.press('Enter')
  await visible('Bullet list').click()
  await editor.type('Create and edit quickly')
  await page.keyboard.press('Enter')
  await editor.type('Share with clear permissions')
  await page.keyboard.press('Enter')
  await visible('Bullet list').click()
  await editor.type('Everything stays available after refresh.')
  await pause(1800)
}

async function importMarkdown() {
  await page.locator('input[type="file"]').setInputFiles(resolve(projectRoot, 'README.md'))
  await pause(1800)
  await page.getByRole('button', { name: /README/ }).first().waitFor({ state: 'visible' })
  await pause(900)
}

async function shareDocument() {
  await page.getByRole('button', { name: /DocHub walkthrough/ }).first().click()
  await pause(700)
  await visible('Share').click()
  await page.getByLabel('Email address').fill(collaboratorEmail)
  await page.getByLabel('Permission').selectOption(collaboratorRole)
  await pause(1000)
  await visible('Send invite').click()
  const shareMessage = page.locator('.share-message')
  await shareMessage.waitFor({ state: 'visible', timeout: 15000 })
  const shareResult = (await shareMessage.textContent())?.trim()
  if (shareResult !== 'Access updated successfully.') throw new Error(`Sharing failed: ${shareResult || 'unknown error'}`)
  await pause(1500)
}

async function demonstrateCollaborator() {
  await visible('Close dialog').click()
  await visible('Sign out').click()
  await pause(1200)
  await signIn(collaboratorEmail, collaboratorPassword)
  await page.getByRole('button', { name: /DocHub walkthrough/ }).first().waitFor({ state: 'visible', timeout: 15000 })
  await pause(1200)
  if (collaboratorRole === 'editor') {
    await page.getByRole('button', { name: /DocHub walkthrough/ }).first().click()
    await page.locator('.ProseMirror').click()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Edited by a collaborator.')
    await pause(1800)
  }
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /DocHub walkthrough/ }).first().waitFor({ state: 'visible', timeout: 15000 })
  await pause(1200)
}

try {
  await page.goto(appUrl, { waitUntil: 'networkidle' })
  await pause(1800)
  await signIn(ownerEmail, ownerPassword)
  await createAndFormatDocument()
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /DocHub walkthrough/ }).first().waitFor({ state: 'visible', timeout: 15000 })
  await pause(1200)
  await importMarkdown()
  await shareDocument()
  await demonstrateCollaborator()
  await page.goto(appUrl, { waitUntil: 'networkidle' })
  await pause(1200)
} finally {
  const video = page.video()
  await context.close()
  await browser.close()
  const webm = video ? await video.path() : null
  if (!webm) throw new Error('Playwright did not produce a video file.')
  const mp4 = join(recordingsDir, `${baseName}.mp4`)
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
  const conversion = spawnSync(ffmpeg, ['-y', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { stdio: 'inherit' })
  if (conversion.status !== 0) throw new Error('FFmpeg could not convert the Playwright recording to MP4.')
  console.log(`Created recording: ${mp4}`)
  console.log(`Size: ${readdirSync(recordingsDir).filter((file) => file.endsWith('.mp4')).join(', ')}`)
}
