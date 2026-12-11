import catalog from './bundledSourceLock.json'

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

export const defaultBundledSourceId = bundledSources[0].id

export const normalizeBundledSourceId = (id: string) =>
  id.startsWith('user_api_builtin_') && !bundledSources.some(source => source.id === id) ? defaultBundledSourceId : id
