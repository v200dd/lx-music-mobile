import catalog from './bundledSourceLock.json'

export const defaultBundledSourceId = 'user_api_builtin_qdy'
export const bundledSources = catalog.sources.map(({ slug, name, version }) => ({
  id: `user_api_builtin_${slug}`,
  name,
  version,
  asset: `bundled-sources/${slug}.js`,
  author: '',
  description: '',
  homepage: '',
  allowShowUpdateAlert: false,
}))
