import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const app = vi.hoisted(() => ({
  component: vi.fn(),
  use: vi.fn(),
  mount: vi.fn(),
  config: {},
}))
const createApp = vi.hoisted(() => vi.fn(() => app))
const pinia = vi.hoisted(() => ({ __pinia: true }))
const createPinia = vi.hoisted(() => vi.fn(() => pinia))
const router = vi.hoisted(() => ({ __router: true }))
const createRouter = vi.hoisted(() => vi.fn(() => router))
const authInit = vi.hoisted(() => vi.fn())
const useAuthStore = vi.hoisted(() => vi.fn(() => ({ init: authInit })))
const setAppInstance = vi.hoisted(() => vi.fn())
const registerBaseComponents = vi.hoisted(() => vi.fn())
const registerRichEditor = vi.hoisted(() => vi.fn())
const registerAdditionalComponents = vi.hoisted(() => vi.fn())
const registerDirectives = vi.hoisted(() => vi.fn())
const registerPluginComponents = vi.hoisted(() => vi.fn())
const ui = vi.hoisted(() => ({ __ui: true }))
const i18n = vi.hoisted(() => ({ __i18n: true }))
const PortalVue = vi.hoisted(() => ({ __portal: true }))

vi.mock('vue', () => ({ createApp }))
vi.mock('pinia', () => ({ createPinia }))
vi.mock('../router', () => ({ createRouter }))
vi.mock('../App.vue', () => ({ default: { name: 'App' } }))
vi.mock('../greetings', () => ({}))
vi.mock('../_init', () => ({}))
vi.mock('../moment-java-format-parser', () => ({}))
vi.mock('../validations', () => ({}))
vi.mock('../i18n', () => ({ default: i18n }))
vi.mock('../plugins', () => ({ registerPluginComponents }))
vi.mock('../directives', () => ({ registerDirectives }))
vi.mock('../components/_globals.js', () => ({
  setAppInstance,
  registerBaseComponents,
  registerRichEditor,
  registerAdditionalComponents,
}))
vi.mock('../state/auth/authStore', () => ({ useAuthStore }))
vi.mock('@ui', () => ({ default: ui }))
vi.mock('@assets/icons', () => ({}))
vi.mock('portal-vue', () => ({ default: PortalVue }))
vi.mock('@fortawesome/vue-fontawesome', () => ({ FontAwesomeIcon: { name: 'FontAwesomeIcon' } }))
vi.mock('../style.css', () => ({}))
vi.mock('../design/app.less', () => ({}))
vi.mock('../components/chat/chat.css', () => ({}))
vi.mock('../modules/digital-signature/components/pdf-styled-content.css', () => ({}))
vi.mock('vue-color/style.css', () => ({}))

const boot = async () => {
  vi.resetModules()
  await import('../main.js')
}

describe('main.js', () => {
  let warn
  let error

  beforeEach(() => {
    vi.clearAllMocks()
    app.config = {}
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    error = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    warn.mockRestore()
    error.mockRestore()
  })

  describe('building the app', () => {
    it('creates the app from the root component and mounts it on #app', async () => {
      await boot()
      expect(createApp).toHaveBeenCalledWith({ name: 'App' })
      expect(app.mount).toHaveBeenCalledWith('#app')
    })

    it('registers the font-awesome component before anything renders', async () => {
      await boot()
      expect(app.component).toHaveBeenCalledWith('font-awesome-icon', {
        name: 'FontAwesomeIcon',
      })
    })

    it('installs the ui kit, portal, router and i18n plugins', async () => {
      await boot()
      const installed = app.use.mock.calls.map(([plugin]) => plugin)
      expect(installed).toEqual([pinia, router, ui, PortalVue, i18n])
    })
  })

  describe('the startup order that matters', () => {
    it('installs pinia before creating the router, which needs it', async () => {
      await boot()
      expect(app.use.mock.calls[0][0]).toBe(pinia)
      expect(createRouter).toHaveBeenCalledWith(pinia)
      expect(createPinia.mock.invocationCallOrder[0]).toBeLessThan(
        createRouter.mock.invocationCallOrder[0]
      )
    })

    it('initialises the auth store before the router, so the auth header is set', async () => {
      await boot()
      expect(useAuthStore).toHaveBeenCalledWith(pinia)
      expect(authInit).toHaveBeenCalled()
      expect(authInit.mock.invocationCallOrder[0]).toBeLessThan(
        createRouter.mock.invocationCallOrder[0]
      )
    })

    it('registers every component set before mounting', async () => {
      await boot()
      const mountedAt = app.mount.mock.invocationCallOrder[0]
      ;[
        registerPluginComponents,
        registerBaseComponents,
        registerRichEditor,
        registerAdditionalComponents,
        registerDirectives,
      ].forEach((fn) => {
        expect(fn).toHaveBeenCalled()
        expect(fn.mock.invocationCallOrder[0]).toBeLessThan(mountedAt)
      })
    })

    it('hands the app instance to the global registrar before it is used', async () => {
      await boot()
      expect(setAppInstance).toHaveBeenCalledWith(app)
      expect(setAppInstance.mock.invocationCallOrder[0]).toBeLessThan(
        registerBaseComponents.mock.invocationCallOrder[0]
      )
    })

    it('passes the app to the registrars that take one', async () => {
      await boot()
      expect(registerPluginComponents).toHaveBeenCalledWith(app)
      expect(registerDirectives).toHaveBeenCalledWith(app)
    })
  })

  describe('the global error handler', () => {
    const handle = (err) => app.config.errorHandler(err, null, 'render')

    it('is installed on the app', async () => {
      await boot()
      expect(app.config.errorHandler).toBeTypeOf('function')
    })

    it('swallows a parentNode error rather than letting it crash the app', async () => {
      await boot()
      handle(new Error('Cannot read properties of null (reading parentNode)'))
      expect(error).not.toHaveBeenCalled()
    })

    it('logs any other error but still does not crash', async () => {
      await boot()
      const err = new Error('something else')
      expect(() => handle(err)).not.toThrow()
      expect(error).toHaveBeenCalledWith('Unhandled error:', err)
    })

    it('survives an error with no message at all', async () => {
      await boot()
      expect(() => handle({})).not.toThrow()
    })
  })

  describe('the unhandled rejection handler', () => {
    it('cancels a parentNode rejection so it never reaches the console', async () => {
      await boot()
      const preventDefault = vi.fn()
      const event = new Event('unhandledrejection')
      event.reason = new Error('null parentNode')
      event.preventDefault = preventDefault
      window.dispatchEvent(event)
      expect(preventDefault).toHaveBeenCalled()
    })

    it('leaves any other rejection alone', async () => {
      await boot()
      const preventDefault = vi.fn()
      const event = new Event('unhandledrejection')
      event.reason = new Error('a real failure')
      event.preventDefault = preventDefault
      window.dispatchEvent(event)
      expect(preventDefault).not.toHaveBeenCalled()
    })

    it('survives a rejection with no reason', async () => {
      await boot()
      const event = new Event('unhandledrejection')
      expect(() => window.dispatchEvent(event)).not.toThrow()
    })

    it('survives a rejection whose reason is not an error', async () => {
      await boot()
      const event = new Event('unhandledrejection')
      event.reason = 'a string'
      expect(() => window.dispatchEvent(event)).not.toThrow()
    })
  })
})
