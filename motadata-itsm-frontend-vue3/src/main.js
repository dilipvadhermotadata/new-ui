import { createApp } from 'vue'
import './greetings'
import App from './App.vue'
import { createRouter } from './router'
// import { pinia } from "./state";
import ui from '@ui'
// Import Ant Design reset styles for proper theming
// import "ant-design-vue/dist/reset.css";
import './style.css' // Tailwind CSS v3 with PostCSS
// Import global LESS styles for custom components
import './design/app.less'
// Import chat styles
import './components/chat/chat.css'
import './modules/digital-signature/components/pdf-styled-content.css'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import '@assets/icons' // Import all icon registrations (custom + specific Font Awesome)
import i18n from './i18n'
import './_init'
import { registerPluginComponents } from './plugins'
import './moment-java-format-parser'
import './validations' // Import validation rules
import { createPinia } from 'pinia'
import PortalVue from 'portal-vue'
import {
  setAppInstance,
  registerBaseComponents,
  registerRichEditor,
  registerAdditionalComponents,
} from './components/_globals.js'
import { registerDirectives } from './directives'
import 'vue-color/style.css'
import { useAuthStore } from './state/auth/authStore'

const app = createApp(App)
app.component('font-awesome-icon', FontAwesomeIcon)

// Set the app instance for global component registration
setAppInstance(app)

// Create Pinia instance first
const pinia = createPinia()
app.use(pinia)

// Initialize auth store to set authorization headers
const authStore = useAuthStore(pinia)
authStore.init()

// Create router after Pinia is initialized
const router = createRouter(pinia)
app.use(router)

app.use(ui)
app.use(PortalVue)
app.use(i18n)

// Set the app instance for global component registration
setAppInstance(app)

// Register plugin components (DynamicScroller, VForm, etc.)
registerPluginComponents(app)

// Register all base components globally
registerBaseComponents()

// Register rich editor component asynchronously
registerRichEditor()

// Register additional components
registerAdditionalComponents()

// Register custom directives (v-floto-popup-scroll, …)
registerDirectives(app)

// Global error handler for DOM parentNode errors
app.config.errorHandler = (err, instance, info) => {
  console.warn('Global error handler:', err)

  // Handle parentNode errors specifically
  if (err.message && err.message.includes('parentNode')) {
    console.warn('Global parentNode error detected, preventing crash')
    return // Prevent error from crashing the app
  }

  // For other errors, log them but don't crash
  console.error('Unhandled error:', err)
}

// Global unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message && event.reason.message.includes('parentNode')) {
    console.warn('Global unhandled parentNode error, preventing crash')
    event.preventDefault()
    return
  }
})

// TFS-42935 M1: a deploy removes the old hashed chunks, so lazy imports from an already-open tab 404.
// Reload once to fetch the new index.html; the time guard stops a reload loop when truly offline.
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'chunk-reload-at'
  try {
    const last = Number(sessionStorage.getItem(KEY)) || 0
    if (Date.now() - last < 10000) return
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

app.mount('#app')
