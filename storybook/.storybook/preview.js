/**
 * Global preview: boots every story inside the same Vue app setup as the
 * product's src/main.js (Pinia, router, M* library, Floto* base components,
 * i18n, icons, directives, portal) and the same design tokens.
 */
// MUST stay the first import: swaps axios' adapter before any product module
// can create its API client. Every product API call is then answered by the
// story's `parameters.mockApi` routes or the shared fixtures.
import { setMockRoutes, requestLog } from '../stories/_shared/mock-api'
import { watchFixedControls } from '../stories/_proposed/switch/fixed-controls'
if (typeof window !== 'undefined') watchFixedControls()
import { setup } from '@storybook/vue3-vite'

import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { ConfigProvider } from 'ant-design-vue'
import { h } from 'vue'
import { withThemeByDataAttribute } from '@storybook/addon-themes'
import { create } from 'storybook/theming'
import PortalVue from 'portal-vue'

// Styles — same order as the product's main.js
import '../stories/_shared/tailwind.css'
import '@/design/app.less'
import '@/components/chat/chat.css'
import 'vue-color/style.css'
import './preview.css'
import '../stories/_proposed/tokens.css' // design-system tokens (type roles) for the suggested components
// Consistent-styling layer for product components, active in Suggested mode
// (html[data-design='suggested']) on sheets that have no new component.
import '../stories/_shared/after.css'

import ui from '@ui'
import { lucideRegistry } from '@ui/components/Icon'
import '@assets/icons'
import { i18n } from '@/i18n'
import { registerPluginComponents } from '@/plugins'
import { setAppInstance, registerBaseComponents, registerRichEditor } from '@components/_globals.js'
import { registerDirectives } from '@directives'
import { installSwitches } from '../stories/_proposed/switch/make'
import { installDevLibrary, setDevPage, registerAppSetup } from '../stories/_shared/dev-library'

// DEV tab: the developers' Storybook page in place of ours (stories/_shared/dev-library.js).
installDevLibrary()
import { useAuthStore } from '@state/auth/authStore'

// ---------------------------------------------------------------------------
// i18n: the product loads translations from the API at runtime. In Storybook
// a missing key falls back to readable text ("request.due_by" → "Due By").
// ---------------------------------------------------------------------------
const humanize = (key) =>
  String(key)
    .split('.')
    .pop()
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase())
if (i18n.global?.setMissingHandler) {
  i18n.global.setMissingHandler((_locale, key) => humanize(key))
}

// Memory router: components with <router-link>/useRoute work without a URL.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    // Named routes the product links to (router-link :to="{ name }"); without them
    // vue-router throws "No match for". Paths as in the product's route files.
    { path: '/t/:ticketType/:id', name: 'ticket.view', component: { render: () => null } }, // modules/ticket/ticket-routes.js
    { path: '/:pathMatch(.*)*', name: 'storybook', component: { render: () => null } },
  ],
})

// Demo sessions for the "User" toolbar. Stores only fetch lookups when a user
// is signed in (utils/auth.js isLoggedIn), so stories default to a technician.
const SESSIONS = {
  technician: { id: 100, name: 'Aarav Shah', email: 'aarav.shah@example.com', userType: 'technician', userLanguage: 'en', timezone: 'UTC' },
  admin: { id: 1, name: 'Admin User', email: 'admin@example.com', userType: 'admin', userLanguage: 'en', timezone: 'UTC' },
  requester: { id: 200, name: 'Priya Nair', email: 'priya.nair@example.com', userType: 'requester', userLanguage: 'en', timezone: 'UTC' },
}
const pinia = createPinia()
// Active right away: some story files call a store while they load (e.g. a
// default date range in TimeRangePicker args), before app.use(pinia) runs.
setActivePinia(pinia)
function applySession(role) {
  const auth = useAuthStore(pinia)
  const user = SESSIONS[role] || null
  auth.$patch({
    user,
    token: user ? { access_token: 'storybook', expires_at: 4102444800 } : null,
    loginType: role === 'requester' ? 'support-portal' : 'technician-portal',
  })
}
// Signed in before any story file loads: helpers that read the user while a
// file loads (e.g. date ranges in the user's timezone) need a session.
applySession('technician')

// The same setup for every story's Vue app and for the DEV SUGGESTED page
// (stories/_shared/dev-library.js mounts that page in its own app).
const configureApp = (app) => {
  setAppInstance(app)
  app.use(pinia)
  applySession('technician')
  app.use(router)
  app.use(ui)
  app.use(PortalVue)
  app.use(i18n)
  registerPluginComponents(app)
  registerBaseComponents()
  registerRichEditor()
  registerDirectives(app)
  // Before | Suggested: product components with an adapter switch with the toolbar.
  installSwitches(app)
}
setup(configureApp)

// Same Ant Design token bridge as App.vue, so text colours follow the theme.
const antdTheme = {
  token: {
    colorText: 'var(--page-text-color)',
    colorTextSecondary: 'var(--neutral-regular)',
    colorTextDisabled: 'var(--neutral-light)',
    colorTextPlaceholder: 'var(--neutral-light)',
    colorTextHeading: 'var(--page-text-color)',
    colorTextDescription: 'var(--neutral-regular)',
    colorTextLabel: 'var(--page-text-color)',
    colorTextBase: 'var(--page-text-color)',
  },
}

// DEV SUGGESTED page: same app setup and Ant token bridge as a story.
registerAppSetup(configureApp, {
  setup: (_, { slots }) => () => h(ConfigProvider, { theme: antdTheme }, () => h('div', { class: 'sb-app-surface' }, slots.default?.())),
})

const withAppShell = (story, context) => {
  const dir = context.globals.direction || 'ltr'
  const mode = context.globals.designMode
  // dev = DEV, dev-suggested = DEV SUGGESTED, before = CODE, suggested (or old 'after') = CODE SUGGESTED
  document.documentElement.setAttribute('data-design', ['after', 'suggested'].includes(mode) ? 'suggested' : ['dev', 'dev-suggested'].includes(mode) ? mode : 'before')
  setDevPage(context)
  document.documentElement.setAttribute('dir', dir)
  return {
    components: { story, ConfigProvider },
    setup: () => ({ antdTheme, dir }),
    template: `
      <ConfigProvider :theme="antdTheme" :direction="dir">
        <div class="sb-app-surface" :dir="dir"><story /></div>
      </ConfigProvider>`,
  }
}

// The product registers its icon sets with fire-and-forget dynamic imports
// (src/assets/icons/index.js); the Lucide sets load as a sequential chain whose
// last link is lucide.js. Wait until that chain has really finished — i.e. a
// glyph from lucide.js is in the registry and Font Awesome Light is populated —
// so every <MIcon> glyph exists before a story renders.
let iconsReady
const iconsRegistered = () =>
  !!lucideRegistry['lucide-plus'] && Object.keys(window.___FONT_AWESOME___?.styles?.fal || {}).length > 50
const waitForIcons = () =>
  (iconsReady ||= Promise.all([
    import('@assets/icons/regular'),
    import('@assets/icons/light'),
    import('@assets/icons/duotone'),
    import('@assets/icons/solid'),
    import('@assets/icons/lucide'),
  ]).then(async () => {
    for (let t = 0; t < 200 && !iconsRegistered(); t++) await new Promise((r) => setTimeout(r, 50))
  }))

/** @type { import('@storybook/vue3-vite').Preview } */
const preview = {
  loaders: [
    async ({ parameters, globals }) => {
      applySession(parameters.session || globals.session || 'technician')
      setMockRoutes(parameters.mockApi)
      requestLog.length = 0
      await waitForIcons()
      return {}
    },
  ],
  decorators: [
    withAppShell,
    withThemeByDataAttribute({
      themes: { Light: 'light-theme', Dark: 'dark-theme' },
      defaultTheme: 'Light',
      attributeName: 'data-theme',
      parentSelector: 'body',
    }),
  ],
  globalTypes: {
    // Driven by the Before/After switch in .storybook/manager.js (no toolbar menu here).
    designMode: { description: "DEV = the developers' Storybook · DEV SUGGESTED = their library made consistent · CODE = the product code today · CODE SUGGESTED = the proposed new design system" },
    session: {
      description: 'Signed-in user (drives role-dependent UI and data loading)',
      toolbar: {
        title: 'User',
        icon: 'user',
        items: [
          { value: 'technician', title: 'Technician' },
          { value: 'admin', title: 'Admin' },
          { value: 'requester', title: 'Requester (support portal)' },
          { value: 'signed-out', title: 'Signed out' },
        ],
        dynamicTitle: true,
      },
    },
    direction: {
      description: 'Text direction (Arabic / Hebrew layouts)',
      toolbar: {
        title: 'Direction',
        icon: 'transfer',
        items: [
          { value: 'ltr', title: 'Left to right' },
          { value: 'rtl', title: 'Right to left' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { direction: 'ltr', session: 'technician', designMode: 'before' },
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    controls: {
      expanded: true,
      sort: 'requiredFirst',
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: { test: 'todo' },
    // Docs pages in Inter too (Storybook's default is Nunito Sans).
    docs: {
      toc: { headingSelector: 'h3', title: 'On this page' },
      theme: create({ base: 'light', fontBase: "'Inter', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif", fontCode: 'ui-monospace, Consolas, monospace' }),
    },
    options: {
      // Sidebar order lives in .storybook/main.js (`storySorts`): this Storybook
      // version sorts on the server and ignores storySort here.
    },
  },
  tags: ['autodocs'],
}

export default preview
