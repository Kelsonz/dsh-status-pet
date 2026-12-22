/**
 * Offline checks for the Status pet bundle: manifest, patch, locales, icons,
 * pet packs (running + done states), the generated PETS block, client CSS,
 * the settings registration and the click-to-switch helpers.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => readFileSync(resolve(root, file), 'utf8')
const errors = []
const check = (ok, message) => { if (!ok) errors.push(message) }

const pkg = JSON.parse(read('package.json'))
check(typeof pkg.name === 'string' && pkg.name.length > 0, 'package.json: missing name')
check(/^0\.\d+\.\d+$/.test(String(pkg.version)), `package.json: odd version ${pkg.version}`)
check(pkg.type === 'module', 'package.json: type must be module')
check(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'package.json: missing dsh.bundle.patch')
check(pkg.dsh?.client?.platform === 'web', 'package.json: dsh.client.platform must be web')
check(Array.isArray(pkg.dsh?.client?.inject), 'package.json: dsh.client.inject must be an array')
check(typeof pkg.engines?.dsh === 'string', 'package.json: missing engines.dsh')
check(typeof pkg.scripts?.['build:pets'] === 'string', 'package.json: missing build:pets script')
for (const [sub, target] of Object.entries(pkg.exports ?? {})) {
  check(existsSync(resolve(root, target.replace('*', 'en'))), `package.json: export ${sub} target is missing`)
}
for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'README.md', 'LICENSE', 'NOTICE.md', 'CHANGELOG.md', 'SECURITY.md', 'scripts/check.mjs', 'scripts/build-pets.mjs', 'scripts/add-pet.mjs', 'pets/klee/pet.json', 'pets/klee/klee-running.gif', 'pets/klee/klee-done.gif', 'assets/icon-180.png']) {
  check(existsSync(resolve(root, file)), `missing file: ${file}`)
}

const patch = read('cordis.patch.yml')
check(/- insert:/.test(patch) && /id:\s*status-pet/.test(patch), 'cordis.patch.yml: missing status-pet row')
check(patch.includes(`name: '${pkg.name}'`), 'cordis.patch.yml: row name must be the package name')

for (const lang of ['zh', 'en']) {
  const meta = JSON.parse(read(`locale/${lang}.json`)).meta ?? {}
  check(typeof meta.title === 'string' && meta.title.length > 0, `locale/${lang}.json: missing title`)
  check(typeof meta.description === 'string' && meta.description.length > 20, `locale/${lang}.json: missing description`)
}
const zhMetaKeys = Object.keys(JSON.parse(read('locale/zh.json')).meta).sort().join(',')
const enMetaKeys = Object.keys(JSON.parse(read('locale/en.json')).meta).sort().join(',')
check(zhMetaKeys === enMetaKeys, 'locale: zh/en meta keys differ')

const svg = read('icon.svg')
check(/^<svg[\s>]/.test(svg.trim()), 'icon.svg: not SVG')
check(/width="36"[\s\S]*height="36"|height="36"[\s\S]*width="36"/.test(svg), 'icon.svg: expected 36x36')
check(!/<script|<style|<image|foreignObject/i.test(svg), 'icon.svg: unexpected active content')

// ---------------------------------------------------------------- pet packs

const petDirs = readdirSync(resolve(root, 'pets'), { withFileTypes: true }).filter((entry) => entry.isDirectory())
check(petDirs.length >= 1, 'pets/: expected at least one pack')
const packMeta = JSON.parse(read('pets/klee/pet.json'))
check(typeof packMeta.name?.zh === 'string' && typeof packMeta.name?.en === 'string', 'pets/klee/pet.json: missing localized names')
check(packMeta.states?.running === 'klee-running.gif', 'pets/klee/pet.json: expected states.running to be klee-running.gif')
check(packMeta.states?.done === 'klee-done.gif', 'pets/klee/pet.json: expected states.done to be klee-done.gif')
const runningBytes = readFileSync(resolve(root, 'pets/klee/klee-running.gif'))
const doneBytes = readFileSync(resolve(root, 'pets/klee/klee-done.gif'))
for (const [label, bytes, expected] of [['running', runningBytes, 16], ['done', doneBytes, 64]]) {
  check(bytes.subarray(0, 3).toString('ascii') === 'GIF', `pets/klee/klee-${label}.gif: not a GIF`)
  check(bytes.readUInt16LE(6) === expected && bytes.readUInt16LE(8) === expected, `pets/klee/klee-${label}.gif: expected ${expected}x${expected}`)
}

// -------------------------------------------------------------- client half

let loaded = null
globalThis.window = {
  __ModuleLoader__: { load(config) { loaded = config } },
  localStorage: { getItem() { return null }, setItem() {} },
}
await import(pathToFileURL(resolve(root, 'client.js')).href)
check(loaded !== null, 'client.js: must call window.__ModuleLoader__.load')
check(loaded?.id === pkg.name, `client.js: loader id ${String(loaded?.id)} must equal ${pkg.name}`)

const fakeReact = {
  createElement(type, props, ...children) { return { type, props: props ?? {}, children } },
  useState(initial) { return [initial, () => {}] },
  useEffect() { return undefined },
}
const plugin = loaded.factory((specifier) => {
  if (specifier === 'react') return fakeReact
  throw new Error(`client.js: unexpected require(${specifier})`)
})
check(Array.isArray(plugin.inject) && plugin.inject.includes('slots') && plugin.inject.includes('locale'), 'client.js: must inject slots and locale')
check(typeof plugin.apply === 'function', 'client.js: apply missing')
const internals = plugin.__internals ?? {}
check(Array.isArray(internals.PETS) && internals.PETS.length >= 1, 'client.js: generated PETS missing (run build:pets)')
const klee = internals.PETS?.find((pet) => pet.id === 'klee')
check(klee !== undefined, 'client.js: generated PETS has no klee pack')
check(klee?.name?.zh === '可莉' && klee?.name?.en === 'Klee', 'client.js: klee names must match pet.json')
check(klee?.states?.running?.mime === 'image/gif', 'client.js: klee running mime must be image/gif')
check(klee?.states?.done?.mime === 'image/gif', 'client.js: klee done mime must be image/gif')
check(klee?.states?.running?.data === runningBytes.toString('base64'), 'client.js: embedded running GIF differs from pets/klee/klee-running.gif')
check(klee?.states?.done?.data === doneBytes.toString('base64'), 'client.js: embedded done GIF differs from pets/klee/klee-done.gif')
check(klee?.states?.running?.data !== klee?.states?.done?.data, 'client.js: running and done images should differ')
check(internals.PET_SIZE === 16, 'client.js: PET_SIZE must be 16')
check(typeof internals.stateImage === 'function' && internals.stateImage(klee.states.running).startsWith('url("data:image/gif;base64,'), 'client.js: stateImage must return a CSS data URL')
check(typeof internals.stateDataUrl === 'function' && internals.stateDataUrl(klee.states.running).startsWith('data:image/gif;base64,'), 'client.js: stateDataUrl must return an inline data URL')
check(internals.effectiveImage?.('running') === klee.states.running, 'client.js: effectiveImage must use the pack image by default')
check(internals.petLabel?.(klee) === '可莉', 'client.js: petLabel must prefer zh')
check(internals.petState?.(klee, 'done') === klee.states.done, 'client.js: petState(done) must select the done image')
check(internals.petState?.({ states: { running: klee.states.running } }, 'done') === klee.states.running, 'client.js: a pack without done must fall back to running')
check(internals.nextIndex(0, 3) === 1 && internals.nextIndex(2, 3) === 0 && internals.nextIndex(4, 1) === 0, 'client.js: nextIndex must cycle correctly')
check(internals.picks?.running === 'klee' && internals.picks?.done === 'klee', 'client.js: initial picks must be klee/klee')
check(typeof internals.setPick === 'function' && typeof internals.cyclePick === 'function', 'client.js: pick helpers missing')
check(typeof internals.STORAGE_KEYS?.running === 'string' && typeof internals.STORAGE_KEYS?.done === 'string', 'client.js: STORAGE_KEYS missing')
for (const lang of ['zh', 'en']) {
  const dict = internals.LOCALES?.[lang] ?? {}
  for (const key of ['sectionTitle', 'sectionHint', 'runningLabel', 'doneLabel', 'runningWhere', 'doneWhere', 'packLabel', 'previewAlt', 'sourcePack', 'sourceCustom', 'chooseImage', 'restorePack', 'sectionNote', 'imageType', 'imageSize', 'imageRead', 'imageStore']) {
    check(typeof dict[key] === 'string' && dict[key].length > 0, `client.js: ${lang} locale missing ${key}`)
  }
}
check(Object.keys(internals.LOCALES?.zh ?? {}).sort().join() === Object.keys(internals.LOCALES?.en ?? {}).sort().join(), 'client.js: locale key mismatch')

const css = internals.CSS ?? ''
check(css.includes('[data-chat-running="true"]'), 'client.js: missing running-status anchor selector')
check(css.includes('[class*="runningContent"]'), 'client.js: missing runningContent selector')
check(css.includes('[data-turn-tail]'), 'client.js: missing completed-turn anchor selector')
check(css.includes('[data-clock="end"]'), 'client.js: missing completed actions selector')
check(css.includes('class*="endInfo"'), 'client.js: missing endInfo selector')
check(css.includes('::after'), 'client.js: pet must be an ::after decoration')
check(css.includes('var(--dsh-status-pet-running'), 'client.js: running rule must use the running image variable')
check(css.includes('var(--dsh-status-pet-done'), 'client.js: done rule must use the done image variable')
check(css.includes('pointer-events: none'), 'client.js: pet must not intercept pointer input')
check(css.includes('cursor: pointer'), 'client.js: pet area should show the switch cursor')
check(css.includes('.dshsp-page') && css.includes('.dshsp-preview-img') && css.includes('.dshsp-state-card'), 'client.js: settings page CSS missing')

// ------------------------------------------------------------- apply wiring

const styles = []
const cleanups = []
const listeners = new Map()
const varSets = []
const removedVars = []
const dictionaries = {}
const injectedSlots = []
const slotRegistrations = []
let removedListeners = 0
const rootElement = {
  style: {
    setProperty(name, value) { varSets.push([name, value]) },
    removeProperty(name) { removedVars.push(name) },
  },
  dataset: {},
}
globalThis.document = {
  documentElement: rootElement,
  head: { appendChild(node) { styles.push(node) } },
  createElement() { return { dataset: {}, textContent: '', remove() { this.removed = true } } },
  addEventListener(type, fn, capture) { listeners.set(type, fn) },
  removeEventListener(type) { listeners.delete(type); removedListeners += 1 },
}
const tFor = (ns) => (key, params) => {
  const template = dictionaries[ns]?.zh?.[key] ?? key
  if (params === undefined) return template
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}
plugin.apply({
  effect(fn) { const dispose = fn(); if (typeof dispose === 'function') cleanups.push(dispose) },
  locale: {
    register(ns, dicts) { dictionaries[ns] = dicts; return () => {} },
    bind(ns) { return tFor(ns) },
  },
  slots: {
    inject(key, install) { injectedSlots.push(key); const dispose = install(); if (typeof dispose === 'function') cleanups.push(dispose); return dispose },
    register(options, component) { slotRegistrations.push({ options, component }); return () => {} },
  },
})
const zhT = (key, params) => {
  const template = dictionaries['status-pet']?.zh?.[key] ?? key
  if (params === undefined) return template
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}

check(varSets.length === 2, 'client.js: apply must set both state image variables')
check(varSets[0]?.[0] === '--dsh-status-pet-running' && varSets[1]?.[0] === '--dsh-status-pet-done', 'client.js: apply must set running and done image variables')
check(varSets[0]?.[1]?.includes('data:image/gif;base64,'), 'client.js: running variable must hold the embedded GIF')
check(varSets[1]?.[1]?.includes('data:image/gif;base64,'), 'client.js: done variable must hold the embedded GIF')
check(varSets[0]?.[1] !== varSets[1]?.[1], 'client.js: running and done variables must differ')
check(rootElement.dataset.dshStatusPetRunning === 'klee' && rootElement.dataset.dshStatusPetDone === 'klee', 'client.js: apply must record both selected pet ids')
check(styles.length === 1 && styles[0].textContent === css, 'client.js: apply must append the pet stylesheet')
check(styles[0].dataset.plugin === 'dsh-status-pet', 'client.js: stylesheet dataset missing')
check(listeners.has('click'), 'client.js: apply must install the click-to-switch listener')
check(dictionaries['status-pet'] !== undefined, 'client.js: apply must register the locale dictionaries')
check(injectedSlots.includes('settings.section'), 'client.js: must contribute a settings section')
check(injectedSlots.includes('settings.section.icon'), 'client.js: must contribute the settings section icon')
const settingsReg = slotRegistrations.find((entry) => entry.options.name === 'settings.section')
check(settingsReg !== undefined, 'client.js: missing settings.section registration')
check(settingsReg?.options?.id === 'status-pet', 'client.js: settings section id mismatch')
check(settingsReg?.options?.locale === 'status-pet', 'client.js: settings registration locale mismatch')
check(typeof settingsReg?.options?.label === 'function' && settingsReg.options.label() === '状态桌宠', 'client.js: settings section label mismatch')
check(typeof settingsReg?.component === 'function', 'client.js: settings component missing')
const iconReg = slotRegistrations.find((entry) => entry.options.name === 'settings.section.icon')
check(iconReg !== undefined, 'client.js: missing settings.section.icon registration')
check(iconReg?.options?.id === 'status-pet', 'client.js: settings icon id mismatch')
check(typeof iconReg?.component === 'function', 'client.js: settings icon component missing')
const iconTree = iconReg.component({ size: 18, active: true })
check(iconTree?.type === 'svg' && iconTree.props?.width === 18, 'settings: icon should accept the requested size')

// The settings page renders two previews, two state pickers and two uploads.
const flatten = (node, out = []) => {
  if (Array.isArray(node)) { for (const child of node) flatten(child, out); return out }
  if (node === null || node === undefined || typeof node !== 'object') return out
  out.push(node)
  if (Array.isArray(node.children)) for (const child of node.children) flatten(child, out)
  return out
}
const settingsTree = settingsReg.component({ t: zhT })
check(settingsTree?.props?.className === 'dshsp-page', 'settings: page root class missing')
const settingsNodes = flatten(settingsTree)
const selects = settingsNodes.filter((node) => node?.type === 'select')
check(selects.length === 2, `settings: expected 2 state selects, got ${selects.length}`)
check(selects.map((node) => node.props['data-dsh-status-pet-state']).join(',') === 'running,done', 'settings: selects must be labelled running and done')
check(selects.every((node) => flatten(node).filter((child) => child?.type === 'option').length === 1), 'settings: selects must list pet options')
check(selects.every((node) => node.props.value === 'klee'), 'settings: selects must start on the current picks')
const previews = settingsNodes.filter((node) => node?.type === 'img' && node.props['data-dsh-status-pet-preview'] !== undefined)
check(previews.length === 2, `settings: expected 2 previews, got ${previews.length}`)
check(previews.every((node) => node.props.src.startsWith('data:image/gif;base64,')), 'settings: previews must show the GIF data URLs')
check(previews.map((node) => node.props['data-dsh-status-pet-preview']).join(',') === 'running,done', 'settings: previews must match states')
const uploads = settingsNodes.filter((node) => node?.type === 'input' && node.props.type === 'file')
check(uploads.length === 2 && uploads.every((node) => node.props.accept.includes('image/gif')), 'settings: page must offer two image uploads')

// A second synthetic pack exercises both the settings selects and click cycling.
internals.PETS.push({ id: 'test-second', name: { zh: '测试', en: 'Test' }, states: klee.states })
const settingsTree2 = settingsReg.component({ t: zhT })
const selects2 = flatten(settingsTree2).filter((node) => node?.type === 'select')
check(flatten(selects2[0]).filter((node) => node?.type === 'option').length === 2, 'settings: a new pack must appear as an option')

// A custom image overrides the pack image for that state only; the preview follows it.
const custom = { mime: 'image/gif', data: 'AAAA', name: 'custom.gif' }
check(internals.setCustomImage('running', custom) === true, 'settings: setCustomImage must succeed')
check(internals.customImages.running === custom, 'settings: custom image must be stored')
check(internals.effectiveImage('running') === custom, 'settings: custom image must take precedence')
check(rootElement.dataset.dshStatusPetRunningCustom === '1', 'settings: custom flag must be set')
check(rootElement.dataset.dshStatusPetDoneCustom === undefined, 'settings: custom running image must not flag done')
const settingsTree3 = settingsReg.component({ t: zhT })
const runningPreview = flatten(settingsTree3).find((node) => node?.type === 'img' && node.props['data-dsh-status-pet-preview'] === 'running')
check(runningPreview?.props?.src === internals.stateDataUrl(custom), 'settings: preview must use the custom image')

selects2[0].props.onChange({ target: { value: 'test-second' } })
check(internals.customImages.running === null, 'settings: choosing a pack must clear the custom image')
check(internals.picks.running === 'test-second' && internals.picks.done === 'klee', 'settings: changing running must not change done')
check(rootElement.dataset.dshStatusPetRunning === 'test-second', 'settings: running pick must update the page')
selects2[1].props.onChange({ target: { value: 'test-second' } })
check(internals.picks.done === 'test-second', 'settings: changing done must update the done pick')
selects2[1].props.onChange({ target: { value: 'klee' } })
check(internals.picks.done === 'klee', 'settings: done pick must be settable back to klee')

class FakeElement {
  closest() { return null }
  querySelector() { return null }
}
const runContent = new FakeElement()
runContent.getBoundingClientRect = () => ({ left: 0, right: 100, top: 0, bottom: 28 })
const runRow = new FakeElement()
runRow.querySelector = (selector) => (selector === '[class*="runningContent"]' ? runContent : null)
runRow.lastElementChild = runContent
const runTarget = new FakeElement()
runTarget.closest = (selector) => (selector === '[data-chat-running="true"]' ? runRow : null)

const doneContent = new FakeElement()
doneContent.getBoundingClientRect = () => ({ left: 0, right: 100, top: 0, bottom: 28 })
const doneTail = new FakeElement()
doneTail.querySelector = (selector) => (selector === '[class*="endInfo"]' ? doneContent : null)
const doneTarget = new FakeElement()
doneTarget.closest = (selector) => (selector === '[data-turn-tail]' ? doneTail : null)

globalThis.Element = FakeElement
const click = listeners.get('click')
click({ target: runTarget, clientX: 90, clientY: 14 })
check(internals.picks.running === 'klee', 'client.js: clicking the running pet must cycle the running pick')
click({ target: runTarget, clientX: 80, clientY: 14 })
check(internals.picks.running === 'klee', 'client.js: clicking 20px from the right edge must not switch pets')
click({ target: runTarget, clientX: 85, clientY: 14 })
check(internals.picks.running === 'test-second', 'client.js: clicking inside the 16px pet area must switch pets')
click({ target: runTarget, clientX: 90, clientY: 14 })
check(internals.picks.running === 'klee', 'client.js: clicking the running pet must cycle the running pick (again)')
check(internals.picks.done === 'klee', 'client.js: clicking the running pet must not change done')
click({ target: runTarget, clientX: 10, clientY: 14 })
check(internals.picks.running === 'klee', 'client.js: clicking the running text must not switch pets')
click({ target: doneTarget, clientX: 90, clientY: 14 })
check(internals.picks.done === 'test-second', 'client.js: clicking the done pet must cycle the done pick')
check(internals.picks.running === 'klee', 'client.js: clicking the done pet must not change running')
click({ target: doneTarget, clientX: 10, clientY: 14 })
check(internals.picks.done === 'test-second', 'client.js: clicking the done text/usage/time must not switch pets')
click({ target: doneTarget, clientX: 90, clientY: 14 })
check(internals.picks.done === 'klee', 'client.js: clicking the done pet area again must wrap back')
internals.PETS.pop()

for (const dispose of cleanups.reverse()) dispose()
check(styles[0].removed === true, 'client.js: dispose must remove the stylesheet')
check(removedVars.includes('--dsh-status-pet-running') && removedVars.includes('--dsh-status-pet-done'), 'client.js: dispose must clear both image variables')
check(rootElement.dataset.dshStatusPetRunning === undefined && rootElement.dataset.dshStatusPetDone === undefined, 'client.js: dispose must clear the selected ids')
check(removedListeners === 1, 'client.js: dispose must remove the click listener')

if (errors.length > 0) {
  console.error(errors.map((e) => `- ${e}`).join('\n'))
  process.exit(1)
}
console.log(`check ok: ${pkg.name}@${pkg.version} — manifest, ${petDirs.length} pet pack(s), running+done GIFs, settings row, selector switch`)
