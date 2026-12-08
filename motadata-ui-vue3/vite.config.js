import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  optimizeDeps: {
    exclude: ['moment'],
  },
  css: {
    preprocessorOptions: {
      less: {
        // Makes the shared variables (and CSS-variable themes) available in every .less file
        additionalData: `@import "@/style/variables.less";`,
        javascriptEnabled: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3003,
    strictPort: true,
    host: true,
    open: false,
  },
})
