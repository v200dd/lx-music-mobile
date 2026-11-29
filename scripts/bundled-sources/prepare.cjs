const fs = require('node:fs/promises')
const path = require('node:path')
const { createHash } = require('node:crypto')
const lock = require('../../src/config/bundledSourceLock.json')
const adapt = require('./adapt.cjs')
const defaultRoot = path.resolve(__dirname, '../../android/app/build/generated/lx-presets/assets')
const output = path.join(process.env.LX_PRESET_ASSET_ROOT || defaultRoot, 'bundled-sources')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

async function inputBytes(entry) {
  if (process.env.LX_SOURCE_DIR) return fs.readFile(path.join(process.env.LX_SOURCE_DIR, entry.path))
  const url = `https://raw.githubusercontent.com/pdone/lx-music-source/${lock.revision}/${entry.path}`
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error' })
  if (!res.ok) throw Error(`${entry.slug}: HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

async function prepare() {
  await fs.mkdir(output, { recursive: true })
  const expected = new Set(lock.sources.map(e => `${e.slug}.js`))
  for (const entry of lock.sources) {
    const dest = path.join(output, `${entry.slug}.js`)
    const existing = await fs.readFile(dest).catch(err => { if (err.code !== 'ENOENT') throw err })
    if (existing && sha(existing) === entry.assetSha256) continue
    // Reuse hash-verified assets prepared by npm run test:sources, if present.
    if (process.env.LX_PRESET_ASSET_ROOT) {
      const cached = await fs.readFile(path.join(defaultRoot, 'bundled-sources', `${entry.slug}.js`)).catch(err => { if (err.code !== 'ENOENT') throw err })
      if (cached && sha(cached) === entry.assetSha256) {
        await fs.writeFile(dest, cached)
        continue
      }
    }
    const raw = await inputBytes(entry)
    if (sha(raw) !== entry.sha256) throw Error(`Upstream hash mismatch: ${entry.path}`)
    const asset = await adapt(entry, raw.toString('utf8'))
    if (sha(asset) !== entry.assetSha256) throw Error(`Prepared asset hash mismatch: ${entry.slug}`)
    const tmp = `${dest}.${process.pid}.tmp`
    try {
      await fs.writeFile(tmp, asset)
      await fs.rename(tmp, dest)
    } finally {
      await fs.rm(tmp, { force: true })
    }
  }
  for (const name of await fs.readdir(output)) {
    if (name.endsWith('.js') && !expected.has(name)) await fs.unlink(path.join(output, name))
  }
  console.log(`${expected.size} verified source assets ready`)
}

if (require.main === module) prepare().catch(err => { console.error(err.message); process.exitCode = 1 })
module.exports = { output }
