// Only transform bytes verified by prepare.cjs against the immutable source lock.
const babel = require('@babel/core')
const terser = require('terser')

const publicBackends = new Set(['GDStudio', '念心直链', '酷我手机版', 'Migu API', '落月QQ', 'FFAPI', 'vkeys'])
const publicHosts = new Set(['musicserver.haitangw.cc', 'nmobi.kuwo.cn', 'c.wwwweb.top', 'oiapi.net'])
const property = (obj, key) => obj.properties.find(p => (p.key?.name || p.key?.value) === key)?.value
const babelOptions = { configFile: false, babelrc: false, comments: false }

async function publicRoutes(entry, source) {
  const ast = babel.parseSync(source, babelOptions)
  let tables = 0
  babel.traverse(ast, {
    VariableDeclarator({ node: { id, init } }) {
      if (entry.slug === 'helloworld' && id.name === 'CONFIG') {
        for (const platform of init.properties) {
          const apis = property(platform.value, 'apis')
          apis.elements = apis.elements.filter(api => publicHosts.has(new URL(property(api, 'api').value).hostname))
          if (!apis.elements.length) throw Error(`No public route for ${platform.key.name}`)
          tables++
        }
      } else if (entry.slug !== 'helloworld' && /^(TX|WY|KW|KG|MG|QS)_BACKENDS$/.test(id.name)) {
        init.elements = init.elements.filter(e => e.type === 'ObjectExpression' && publicBackends.has(property(e, 'name')?.value))
        if (id.name !== 'QS_BACKENDS' && !init.elements.length) throw Error(`No public route for ${id.name}`)
        tables++
      }
    },
  })
  if (tables < 5) throw Error(`Unexpected route table layout: ${entry.slug}`)
  const { code } = babel.transformFromAstSync(ast, undefined, babelOptions)
  const clean = await terser.minify(code, { compress: { toplevel: true, passes: 3, drop_console: true }, mangle: false, format: { beautify: true, comments: false } })
  if (/qm_keyst|X-Card-Key|QQ越权|X-Token/i.test(clean.code)) throw Error(`Non-public route survived pruning: ${entry.slug}`)
  return `/*! ${entry.name} ${entry.version} · public-route edition\n * Upstream author and original: pdone/lx-music-source/${entry.path} (revision in bundledSourceLock.json).\n */\n${clean.code}\n`
}

module.exports = async(entry, source) => {
  switch (entry.slug) {
    case 'helloworld': case 'jiexiang': case 'xinglan': return publicRoutes(entry, source)
    case 'xinghai': return source.replace(/^ {4}(ensureTokenFresh|probeDomains|fetchIp|checkUpdate)\(\);$/gm, '')
    case 'hyw': return source.replace('const UPDATE_ENABLE = true', 'const UPDATE_ENABLE = false')
    case 'suyin': return source.replace(/\/\/ ========== 配置界面 ==========.*?(?=\/\/ ========== 初始化 ==========)/s, '')
    default: return source
  }
}
