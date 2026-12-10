/**
 * Storybook for ServiceOps (Motadata ITSM).
 *
 * This workspace lives beside the product and the UI library and reads their
 * sources directly — nothing is copied. It mirrors the product's own Vite setup
 * (aliases, LESS globals, Tailwind v4, SVG loader) so every component renders
 * exactly as it does in the app.
 *
 *   new-ui/
 *   ├─ motadata-ui-vue3/            → M* component library   (@ui, @motadata/ui)
 *   ├─ motadata-itsm-frontend-vue3/ → product + Floto* components (@, @components …)
 *   └─ storybook/                   → this workspace
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { mergeConfig } from 'vite'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '..', '..')
const PRODUCT = path.join(ROOT, 'motadata-itsm-frontend-vue3')
const UI = path.join(ROOT, 'motadata-ui-vue3', 'src')
const P = (...p) => path.join(PRODUCT, ...p)
const fwd = (p) => p.replace(/\\/g, '/')

// Load the product's own Vite plugins from the product's node_modules so the
// versions match what the app ships with.
const productRequire = createRequire(P('package.json'))
const fromProduct = async (pkg) => {
  const mod = await import(pathToFileURL(productRequire.resolve(pkg)).href)
  return mod.default?.default || mod.default || mod
}

/**
 * Before | Suggested switch for docs pages. A story's import of a product
 * component ('@ui/components/Alert/Alert.vue', a barrel like '@ui/components/Menu',
 * or '@components/…vue') is redirected to a virtual module that re-exports the
 * same names wrapped by stories/_proposed/switch/make.js. Before renders the
 * untouched product component; Suggested renders the suggested one. Files under
 * stories/_proposed import the real components (not redirected).
 */
const STORIES = fwd(path.resolve(here, '..', 'stories'))
const MAKE = fwd(path.join(STORIES, '_proposed', 'switch', 'make.js'))
const VIRTUAL = '\0ds-switch:'
const exportNames = (src) => {
  const names = new Set()
  for (const m of src.matchAll(/export\s*\{([^}]+)\}/g)) for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop(); if (n) names.add(n) }
  for (const m of src.matchAll(/export\s+(?:const|let|function|class)\s+(\w+)/g)) names.add(m[1])
  names.delete('default')
  return [...names]
}
const dsSwitch = () => ({
  name: 'ds-switch',
  enforce: 'pre',
  async resolveId(id, importer) {
    if (!importer) return null
    // Aliases are already applied here: '@ui/components/…' arrives as an absolute path.
    const f = fwd(id)
    const isProductComponent =
      /^@(ui\/components|components)\//.test(id) ||
      f.startsWith(fwd(path.join(UI, 'components')) + '/') ||
      f.startsWith(fwd(P('src', 'components')) + '/')
    if (!isProductComponent) return null
    const imp = fwd(importer)
    if (!imp.startsWith(STORIES) || imp.includes('/_proposed/') || !/\.stories\.js$/.test(imp)) return null
    return VIRTUAL + id
  },
  async load(vid) {
    if (!vid.startsWith(VIRTUAL)) return null
    const id = vid.slice(VIRTUAL.length)
    const real = await this.resolve(id, MAKE, { skipSelf: true })
    if (!real) return null
    const file = real.id.split('?')[0]
    const isVue = file.endsWith('.vue')
    const src = isVue ? '' : (await import('node:fs')).readFileSync(file, 'utf8')
    const hasDefault = isVue || /export\s+default/.test(src)
    const names = isVue ? [] : exportNames(src)
    const R = JSON.stringify(fwd(real.id))
    return [
      `import * as O from ${R}`,
      `import { wrap } from ${JSON.stringify(MAKE)}`,
      `export * from ${R}`,
      hasDefault ? 'export default wrap(O.default)' : '',
      ...names.map((n) => `export const ${n} = wrap(O.${n})`),
    ].join('\n')
  },
})

/** @type { import('@storybook/vue3-vite').StorybookConfig } */
const config = {
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.@(js|jsx|mjs)'],
  // Sidebar order. In this Storybook version the server sorts the index from
  // `storySorts` here; `parameters.options.storySort` in preview.js is not used.
  // Same shape as the reference design system: root headings, a flat A–Z
  // Components list, then Layout; product-only components follow.
  storySorts: [
    {
      method: 'alphabetical',
      order: [
        'Introduction',
        ['Welcome', 'Getting Started', 'Contributing'],
        'Design System Audit',
        ['Overview', 'All components', 'Colours', 'Component Inventory'],
        // The proposed new design system ("Suggested" in the toolbar switch).
        'Suggested Design System',
        ['Overview', 'Change log', 'Foundations', 'Actions', 'Forms', 'Feedback', 'Overlays', 'Data display', 'Navigation', 'Layout'],
        // Everything below is A–Z inside its section (method: 'alphabetical'),
        // so any component can be found by name.
        'Foundation',
        'Components',
        'Layout',
        'App Components',
        'Patterns',
        '*',
      ],
    },
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes'],
  framework: {
    name: '@storybook/vue3-vite',
    options: {},
  },
  staticDirs: [
    { from: '../../motadata-itsm-frontend-vue3/public', to: '/' },
    // DEV tab: copy of the developers' Storybook pages (scripts/sync-dev-library.mjs)
    { from: '../dev-library', to: '/dev-library' },
    // Inter (the product's font) for the Storybook interface too: manager-head.html loads it from here.
    { from: '../../motadata-itsm-frontend-vue3/src/assets/fonts/inter', to: '/fonts/inter' },
  ],
  docs: { defaultName: 'Docs' },
  core: { disableTelemetry: true },

  async viteFinal(base) {
    const vue = await fromProduct('@vitejs/plugin-vue')
    const tailwind = await fromProduct('@tailwindcss/vite')
    const svgLoader = await fromProduct('vite-svg-loader')

    return mergeConfig(base, {
      plugins: [dsSwitch(), vue(), tailwind(), svgLoader()],
      // Product templates use root paths like <img src="/images/x.svg">; the build
      // resolves those against publicDir, so it must be the product's public folder.
      publicDir: P('public'),
      define: {
        global: 'globalThis',
        'import.meta.env.VITE_APP_VERSION': JSON.stringify(
          JSON.stringify({ shortHash: 'storybook' })
        ),
      },
      resolve: {
        // Same path aliases as the product's vite.config.js.
        alias: [
          { find: '@ui', replacement: UI },
          { find: '@motadata/ui', replacement: UI },
          { find: '@src', replacement: P('src') },
          { find: '@state', replacement: P('src', 'state') },
          { find: '@utils', replacement: P('src', 'utils') },
          { find: '@modules', replacement: P('src', 'modules') },
          { find: '@plugins', replacement: P('src', 'plugins') },
          { find: '@composables', replacement: P('src', 'composables') },
          { find: '@views', replacement: P('src', 'views') },
          { find: '@components', replacement: P('src', 'components') },
          { find: '@router', replacement: P('src', 'router') },
          { find: '@api', replacement: P('src', 'api') },
          { find: '@i18n', replacement: P('src', 'i18n') },
          { find: '@assets', replacement: P('src', 'assets') },
          { find: '@styles', replacement: P('src', 'styles') },
          { find: '@static', replacement: P('src', 'static') },
          { find: '@mixins', replacement: P('src', 'mixins') },
          { find: '@directives', replacement: P('src', 'directives') },
          { find: '@filters', replacement: P('src', 'filters') },
          { find: '@services', replacement: P('src', 'services') },
          { find: '@store', replacement: P('src', 'store') },
          { find: '@constants', replacement: P('src', 'constants') },
          { find: '@data', replacement: P('src', 'data') },
          { find: '@design', replacement: P('src', 'design', 'index.less') },
          { find: /^@\//, replacement: fwd(P('src')) + '/' },
          { find: '@sb', replacement: path.resolve(here, '..', 'stories', '_shared') },
        ],
        // vue, ant-design-vue, pinia, vue-router and vue-i18n in this folder are
        // npm "file:" links to the product's copies, so deduping them here gives
        // the product, the UI library and Storybook's renderer ONE shared copy.
        dedupe: ['vue', 'ant-design-vue', 'pinia', 'vue-router', 'vue-i18n'],
      },
      css: {
        preprocessorOptions: {
          less: {
            javascriptEnabled: true,
            modifyVars: {
              hack: `true; @import "${fwd(path.join(UI, 'style', 'variables.less'))}"; @import "${fwd(P('src', 'design', 'variable.less'))}";`,
            },
            additionalData: `@import "${fwd(P('src', 'design', 'index.less'))}";`,
          },
        },
      },
      optimizeDeps: {
        exclude: ['vue-i18n', '@intlify/core-base', '@intlify/shared'],
      },
      server: {
        fs: { strict: false, allow: [ROOT] },
      },
      build: { chunkSizeWarningLimit: 8000 },
    })
  },
}

export default config
