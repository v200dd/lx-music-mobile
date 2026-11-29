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

for (const entry of catalog.sources) {
  test(`${entry.slug}: pinned script registers offline with no notices`, () => {
    const script = fs.readFileSync(path.join(output, `${entry.slug}.js`), 'utf8')
    assert.equal(createHash('sha256').update(script).digest('hex'), entry.assetSha256)
    const ctx = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false }, microtaskMode: 'afterEvaluate' })
    const run = code => vm.runInContext(code, ctx, { timeout: 1500 })
    run('const events = []; globalThis.__lx_native_call__ = (_, action, data) => events.push([action, JSON.parse(data)]); globalThis.__lx_native_call__set_timeout = () => {}')
    run(preload)
    run(`lx_setup(...${JSON.stringify(['fixture', `user_api_builtin_${entry.slug}`, entry.name, '', entry.version, '', '', script])})`)
    run(script)
    run('lx.send(lx.EVENT_NAMES.updateAlert, { log: "test", updateUrl: "https://example.invalid" })')
    const events = JSON.parse(run('JSON.stringify(events)'))
    assert.deepEqual(events.map(([type]) => type), ['init'])
    assert.equal(events[0][1].status, true)
    const sources = events[0][1].info.sources
    assert.ok(Object.values(sources).some(s => s.actions.includes('musicUrl') && s.qualitys.length))
    assert.equal(sources.local, undefined)
  })
}

test('first launch, both settings layouts, registration and Android permissions stay clean', () => {
  assert.equal(new Set(catalog.sources.map(s => s.slug)).size, 13)
  assert.ok(catalog.sources.some(s => s.slug === 'qdy'))
  assert.match(read('src/config/bundledSources.ts'), /defaultBundledSourceId = 'user_api_builtin_qdy'/)
  for (const f of ['Main.tsx', 'Vertical/Main.tsx']) {
    assert.doesNotMatch(read(`src/screens/Home/Views/Setting/${f}`), /settings\/(About|Version)|'(about|version)'/)
  }
  const init = read('src/core/init/index.ts')
  assert.doesNotMatch(init, /checkUpdate|cheatTip|showPactModal|isAgreePact/)
  assert.match(init, /initDeeplink\(\)/)
  assert.doesNotMatch(read('src/navigation/registerScreens.tsx'), /PactModal|VersionModal/)
  assert.doesNotMatch(read('android/app/src/main/AndroidManifest.xml'), /REQUEST_INSTALL_PACKAGES/)
})
