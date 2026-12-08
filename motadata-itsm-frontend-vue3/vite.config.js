import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import svgLoader from 'vite-svg-loader'
import path from 'path'
import fs from 'fs'
import { loadEnv } from 'vite'
import gitRepoInfo from 'git-repo-info'

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isProduction = command === 'build' || mode === 'production'

  return {
    define: {
      global: 'globalThis',
      // Sanitize git info - only expose shortHash (VAPT compliance, same as Vue 2)
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(
        JSON.stringify({
          shortHash: gitRepoInfo().abbreviatedSha || 'unknown',
        })
      ),
    },
    base: '/',
    test: {
      globals: true, // Enables global test functions (like `describe`, `it`, `expect`)
      environment: 'jsdom', // Simulates a browser environment
      setupFiles: './src/tests/setup.js',
    },
    optimizeDeps: {
      include: [
        'moment',
        'moment-timezone',
        'lodash-es',
        'vue-virtual-scroller',
        'sockjs-client',
        'webstomp-client',
        'socket.io-client',
      ],
      exclude: ['vue-i18n', '@intlify/core-base', '@intlify/shared'],
      force: true, // Force re-optimization
    },
    css: {
      preprocessorOptions: {
        less: {
          modifyVars: {
            hack: `true; @import "./ui/style/variables.less"; @import "./src/design/variable.less";`,
          },
          javascriptEnabled: true,
          // Make LESS variables globally available
          additionalData: `@import "./src/design/index.less";`,
        },
      },
    },
    plugins: [
      vue(),
      // Only enable devtools in development
      ...(isProduction ? [] : [vueDevTools()]),
      tailwindcss(),
      svgLoader(),
      // QA tools — dev mode only, not in production builds
      // Serves: /qa-dashboard/ (interactive dashboard), /qa/ (knowledge graphs, markdowns)
      ...(isProduction
        ? []
        : [
            {
              name: 'qa-dev-server',
              configureServer(server) {
                const serveDir = (prefix, dir) => {
                  server.middlewares.use(prefix, (req, res, next) => {
                    const filePath = path.join(dir, req.url === '/' ? '/index.html' : req.url)
                    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
                      const ext = path.extname(filePath)
                      const types = {
                        '.html': 'text/html',
                        '.json': 'application/json',
                        '.js': 'application/javascript',
                        '.css': 'text/css',
                        '.md': 'text/markdown',
                      }
                      res.setHeader('Content-Type', types[ext] || 'application/octet-stream')
                      res.setHeader('Access-Control-Allow-Origin', '*')
                      fs.createReadStream(filePath).pipe(res)
                    } else if (req.url === '/' && fs.existsSync(dir)) {
                      // Directory listing for /qa/
                      const files = fs.readdirSync(dir).sort()
                      res.setHeader('Content-Type', 'text/html')
                      res.end(
                        '<html><body style="font-family:monospace;background:#0f1117;color:#e2e8f0;padding:20px"><h2>QA Files</h2><ul>' +
                          files
                            .map(
                              (f) =>
                                '<li><a href="' +
                                prefix +
                                '/' +
                                f +
                                '" style="color:#60a5fa">' +
                                f +
                                '</a></li>'
                            )
                            .join('') +
                          '</ul></body></html>'
                      )
                    } else {
                      next()
                    }
                  })
                }
                serveDir('/qa-dashboard', path.resolve(__dirname, 'tools/qa-dashboard'))
                serveDir('/qa', path.resolve(__dirname, 'tools'))
              },
            },
          ]),
    ],
    server: {
      host: true,
      fs: {
        include: ['./', '../motadata-ui-vue3', 'vue', 'vue-router', 'pinia'],
      },
      port: 3001,
      strictPort: true,
      ...(env.VITE_BASE_URL
        ? // Proxy API endpoints to the production base URL.
          {
            proxy: {
              '/api': {
                target: 'http://172.20.21.18',
                changeOrigin: true,
                ws: true,
              },
            },
          }
        : {}),
    },
    resolve: {
      alias: {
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
        // TFS-42935 H1: don't alias moment-timezone to the 1970-2030 data build; it drops DST after 2030.
      },
      // `ui` (aliased as @ui/@motadata/ui) is a filesystem symlink to the
      // separate motadata-ui-vue3 package, which has its own node_modules
      // with its own copies of vue/ant-design-vue. Without deduping, imports
      // from files reached through that symlink resolve to THOSE copies
      // instead of this app's, silently breaking cross-instance reactivity
      // (e.g. Ant's Collapse never re-rendering on prop changes) even though
      // everything otherwise looks wired up correctly.
      dedupe: ['vue', 'ant-design-vue'],
    },
    build: {
      reportCompressedSize: false, // Disable compressed size reporting for faster builds
      sourcemap: false, // VAPT WAPT-03/05: never emit *.js.map in any build
    },
    esbuild: {
      // VAPT defense-in-depth: strip console.* and debugger from prod bundle
      // to avoid leaking internal state, paths, or tokens via DevTools.
      drop: isProduction ? ['console', 'debugger'] : [],
    },
  }
})
