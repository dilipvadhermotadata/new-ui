import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import fs from 'fs'
import { createRequire } from 'module'

// The UI repo (./ui symlink) carries its own node_modules/vue, and vue-datepicker-next's CJS build
// would require that copy, so its internal refs never re-render under the app's Vue. Point it at the
// ESM build so Vite inlines it and resolves `vue` once (see resolve.dedupe).
const uiDatepickerAlias = (() => {
  try {
    const uiRequire = createRequire(
      path.join(fs.realpathSync(path.resolve(__dirname, './ui')), '/')
    )
    const entry = path.join(path.dirname(uiRequire.resolve('vue-datepicker-next')), 'index.es.js')
    return fs.existsSync(entry) ? [{ find: /^vue-datepicker-next$/, replacement: entry }] : []
  } catch {
    return []
  }
})()

export default defineConfig({
  plugins: [vue()],
  resolve: {
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
    // Keep in sync with vite.config.js — motadata-ui-vue3 (symlinked as
    // ui/@ui/@motadata/ui) ships its own vue/ant-design-vue in its own
    // node_modules; without deduping, tests exercising components reached
    // through that symlink silently get a second Vue instance and reactivity
    // across the boundary breaks (e.g. watchers never re-firing).
    dedupe: ['vue', 'ant-design-vue'],
    alias: [
      ...uiDatepickerAlias,
      ...Object.entries({
        '@': path.resolve(__dirname, './src'),
        '@ui': path.resolve(__dirname, './ui'),
        '@motadata/ui': path.resolve(__dirname, './ui'),
        '@src': path.resolve(__dirname, './src'),
        '@state': path.resolve(__dirname, './src/state'),
        '@utils': path.resolve(__dirname, './src/utils'),
        '@modules': path.resolve(__dirname, './src/modules'),
        '@plugins': path.resolve(__dirname, './src/plugins'),
        '@composables': path.resolve(__dirname, './src/composables'),
        '@views': path.resolve(__dirname, './src/views'),
        '@components': path.resolve(__dirname, './src/components'),
        '@router': path.resolve(__dirname, './src/router'),
        '@api': path.resolve(__dirname, './src/api'),
        '@i18n': path.resolve(__dirname, './src/i18n'),
        '@assets': path.resolve(__dirname, './src/assets'),
        '@styles': path.resolve(__dirname, './src/styles'),
        '@tests': path.resolve(__dirname, './src/tests'),
        '@static': path.resolve(__dirname, './src/static'),
        '@mixins': path.resolve(__dirname, './src/mixins'),
        '@directives': path.resolve(__dirname, './src/directives'),
        '@filters': path.resolve(__dirname, './src/filters'),
        '@services': path.resolve(__dirname, './src/services'),
        '@store': path.resolve(__dirname, './src/store'),
        '@types': path.resolve(__dirname, './src/types'),
        '@constants': path.resolve(__dirname, './src/constants'),
        '@data': path.resolve(__dirname, './src/data'),
        '@design': path.resolve(__dirname, './src/design/index.less'),
        // Fix for imports missing .vue extension
        '@components/inline-edit/inline-edit': path.resolve(
          __dirname,
          './src/components/inline-edit/inline-edit.vue'
        ),
      }).map(([find, replacement]) => ({ find, replacement })),
    ],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    globalSetup: ['./src/tests/global-setup.js'],
    setupFiles: ['./src/tests/setup.js'],
    include: ['src/**/*.{test,spec}.{js,ts}'],
    // Exclude module-colocated E2E folders — Playwright specs live there but
    // share the `.spec.js` extension with Vitest unit tests.
    exclude: ['node_modules', 'dist', 'e2e', 'src/modules/**/e2e/**'],
    css: false,

    // ── Performance optimizations ──
    // Vitest 4: poolOptions removed; use top-level maxWorkers/minWorkers.
    // Cap workers low enough to prevent ENOENT races in coverage/.tmp when
    // many forks/threads write coverage-NNN.json files concurrently.
    pool: 'threads',
    maxWorkers: 4,
    minWorkers: 2,
    // Mock heavy external deps that vmThreads resolves eagerly
    alias: {
      cytoscape: path.resolve(__dirname, './src/tests/mocks/cytoscape.js'),
      'cytoscape-node-html-label': path.resolve(__dirname, './src/tests/mocks/cytoscape-plugin.js'),
      'cytoscape-panzoom': path.resolve(__dirname, './src/tests/mocks/cytoscape-plugin.js'),
      'cytoscape-dagre': path.resolve(__dirname, './src/tests/mocks/cytoscape-plugin.js'),
    },

    coverage: {
      provider: 'v8',
      reporter: ['json', 'html'],
      reportsDirectory: './coverage',
      // A single failing test would otherwise leave the previous run's report in place
      reportOnFailure: true,
      include: ['src/**/*.{js,vue}'],
      exclude: [
        'src/tests/**',
        'src/**/*.test.js',
        'src/**/*.spec.js',
        // Playwright page objects, not app code
        'src/**/e2e/**',
        'src/**/icons.js',
        // Mirrors icons.js: generated icon loaders with no logic
        'src/modules/asset/icons-lazy.js',
        'src/assets/**',
        'src/workers/**',
        'node_modules',
      ],
    },
    server: {
      deps: {
        inline: [/ant-design-vue/, /vue-datepicker-next/],
      },
    },
  },
})
