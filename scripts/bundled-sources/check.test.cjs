const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { createHash } = require('node:crypto')
const { output } = require('./prepare.cjs')
const catalog = require('../../src/config/bundledSourceLock.json')
const root = path.resolve(__dirname, '../..')
const read = name => fs.readFileSync(path.join(root, name), 'utf8')
const preload = read('android/app/src/main/assets/script/user-api-preload.js')

const entry = catalog.sources[0]

function boot() {
  const bytes = fs.readFileSync(path.join(output, `${entry.slug}.js`))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256)
  const script = bytes.toString('utf8')
  const header = script.split('*/', 1)[0].split('\n').map(line => line.trim())
  assert.ok(header.includes(`* @name ${entry.name}`))
  assert.ok(header.includes(`* @version ${entry.version}`))
  const ctx = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false }, microtaskMode: 'afterEvaluate' })
  const run = code => vm.runInContext(code, ctx, { timeout: 6000 })
  run(`
    const events = [], timers = []
    globalThis.__lx_native_call__ = (_, action, data) => events.push([action, JSON.parse(data)])
    globalThis.__lx_native_call__set_timeout = (id, delay) => timers.push([id, delay])
  `)
  run(preload)
  run(`lx_setup(...${JSON.stringify(['fixture', `user_api_builtin_${entry.slug}`, entry.name, '', entry.version, '', '', script])})`)
  run(script)
  const events = () => JSON.parse(run('JSON.stringify(events)'))
  const dispatch = (action, data) => run(`__lx_native__('fixture', ${JSON.stringify(action)}, ${JSON.stringify(JSON.stringify(data))})`)
  for (let ticks = 0; ticks < 120 && !events().some(([type]) => type === 'init'); ticks++) {
    const id = run('timers.sort((a, b) => a[1] - b[1]).shift()?.[0]')
    if (id === undefined) break
    dispatch('__set_timeout__', id)
  }
  return { run, dispatch, events }
}

test('the only pinned preset initializes offline and emits no network requests or update notices', () => {
  assert.deepEqual(catalog.sources.map(source => source.slug), ['allinone'])
  assert.deepEqual(fs.readdirSync(output).filter(file => file.endsWith('.js')), ['allinone.js'])
  const { run, events } = boot()
  run('lx.send(lx.EVENT_NAMES.updateAlert, { log: "test", updateUrl: "https://example.invalid" })')
  const messages = events()
  assert.deepEqual(messages.map(([type]) => type), ['init'])
  assert.equal(messages[0][1].status, true)
  const sources = messages[0][1].info.sources
  assert.ok(sources.wy?.actions.includes('musicUrl') && sources.wy.qualitys.includes('128k'))
  assert.ok(sources.tx?.actions.includes('musicUrl'))
  assert.equal(sources.local, undefined)
})

test('real mobile bridge allows playback after startup and still blocks notices; HTTP stays mocked', () => {
  const { run, dispatch, events } = boot()
  const audio = 'https://audio.example.invalid/fixture.mp3'
  dispatch('request', {
    requestKey: 'play-fixture',
    data: { source: 'wy', action: 'musicUrl', info: { type: '128k', musicInfo: { id: '1', songmid: '1', name: 'Fixture', singer: 'Fixture' } } },
  })
  const sent = new Set()
  let checkedAudio = false
  for (let i = 0; i < 8; i++) {
    const next = events().find(([type, data]) => type === 'request' && !sent.has(data.requestKey))
    if (!next) break
    const { requestKey, options, url } = next[1]
    sent.add(requestKey)
    const isAudio = url === audio
    if (isAudio) {
      assert.equal(options.method.toUpperCase(), 'HEAD')
      checkedAudio = true
    }
    dispatch('response', {
      requestKey, error: null,
      response: {
        statusCode: 200,
        headers: isAudio ? { 'content-type': 'audio/mpeg', 'content-length': '1000000' } : { 'content-type': 'application/json' },
        body: isAudio ? '' : { code: 200, data: { url: audio } },
      },
    })
  }
  assert.ok(checkedAudio, 'playback must validate the audio returned by the mocked API')
  const playback = events().find(([type, data]) => type === 'response' && data.requestKey === 'play-fixture')?.[1]
  assert.equal(playback?.status, true, JSON.stringify(playback))
  assert.equal(playback.result.data.url, audio)
  const before = events().length
  run(`
    let noticeBlocked = false
    lx.request('https://t.me/fixture', {}, err => { noticeBlocked = !!err })
    lx.send(lx.EVENT_NAMES.updateAlert, { log: 'fixture', updateUrl: 'https://example.invalid' })
  `)
  assert.equal(run('noticeBlocked'), true)
  assert.equal(events().length, before)
})

test('first launch, both settings layouts, registration and Android permissions stay clean', () => {
  assert.equal(catalog.shortLink, 'https://url.200996.xyz/yinyue')
  assert.match(read('src/config/bundledSources.ts'), /defaultBundledSourceId = bundledSources\[0\]\.id/)
  assert.match(read('src/config/defaultSetting.ts'), /'common\.apiSource': defaultBundledSourceId/)
  assert.match(read('src/core/apiSource.ts'), /const apiId = normalizeBundledSourceId\(requestedApiId\)/)
  for (const f of ['Main.tsx', 'Vertical/Main.tsx']) {
    assert.doesNotMatch(read(`src/screens/Home/Views/Setting/${f}`), /settings\/(About|Version)|'(about|version)'/)
  }
  const init = read('src/core/init/index.ts')
  assert.doesNotMatch(init, /checkUpdate|cheatTip|showPactModal|isAgreePact/)
  assert.match(init, /initDeeplink\(\)/)
  assert.doesNotMatch(read('src/navigation/registerScreens.tsx'), /PactModal|VersionModal/)
  assert.doesNotMatch(read('android/app/src/main/AndroidManifest.xml'), /REQUEST_INSTALL_PACKAGES/)
})
