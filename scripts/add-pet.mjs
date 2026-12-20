#!/usr/bin/env node
/**
 * Add a pet pack from image files, then rebuild the embedded PETS list.
 *
 * Usage:
 *   node scripts/add-pet.mjs <id> "<显示名>" <running image> [done image]
 *
 * Example:
 *   node scripts/add-pet.mjs nahida "纳西妲" ~/Downloads/nahida-running.gif ~/Downloads/nahida-done.gif
 *
 * The running image is shown after the running-status row; the optional done
 * image is shown after the completed Turn's action row (without a done image,
 * the running image is used for both). Supported: GIF, WebP, PNG, JPEG
 * (<= 1 MiB). Images are copied into pets/<id>/; after building, reload the
 * plugin (plugin_manager set_plugin enabled:true) or refresh DSH.
 */
import { copyFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const [, , id, name, image, doneImage] = process.argv
if (id === undefined || name === undefined || image === undefined) {
  console.error('usage: node scripts/add-pet.mjs <id> "<display name>" <running image> [done image]')
  process.exit(2)
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  console.error('id must be lowercase letters, digits and hyphens')
  process.exit(2)
}

function acceptImage(file, label) {
  const ext = extname(file).toLowerCase()
  if (!['.gif', '.webp', '.png', '.jpg', '.jpeg'].includes(ext)) {
    console.error(`${label}: unsupported image extension (use gif, webp, png, jpg or jpeg)`)
    process.exit(2)
  }
  if (!existsSync(file)) {
    console.error(`${label} not found: ${file}`)
    process.exit(2)
  }
  return ext
}

const runningExt = acceptImage(image, 'running image')
const doneExt = doneImage === undefined ? null : acceptImage(doneImage, 'done image')
const dir = join(root, 'pets', id)
if (existsSync(join(dir, 'pet.json'))) {
  console.error(`pet already exists: pets/${id}`)
  process.exit(2)
}
mkdirSync(dir, { recursive: true })
const states = {}
states.running = `${id}-running${runningExt}`
copyFileSync(image, join(dir, states.running))
if (doneExt !== null) {
  states.done = `${id}-done${doneExt}`
  copyFileSync(doneImage, join(dir, states.done))
}
writeFileSync(join(dir, 'pet.json'), JSON.stringify({ name, states }, null, 2) + '\n')
const result = spawnSync(process.execPath, [join(root, 'scripts', 'build-pets.mjs')], { stdio: 'inherit' })
process.exit(result.status ?? 1)
