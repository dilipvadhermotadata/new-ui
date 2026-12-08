import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const holder = vi.hoisted(() => ({ branding: null }))
const loadModuleTranslations = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const mergeLocaleMessage = vi.hoisted(() => vi.fn())
const constantsLocale = vi.hoisted(() => vi.fn(() => ({ some_key: 'Some value' })))

vi.mock('@state/branding/brandingStore', async () => {
  const { reactive } = await import('vue')
  // A plain object would not be reactive, so the favicon watcher would never fire.
  holder.branding = reactive({ companyFavicon: null })
  return { useBrandingStore: () => holder.branding }
})
vi.mock('@/i18n', () => ({
  default: { global: { locale: { value: 'en' }, mergeLocaleMessage } },
  loadModuleTranslations,
}))
vi.mock('@utils/constants-locale', () => ({ constantsLocale }))

import LoginLayout from '../login-layout.vue'

const iconLink = () => document.querySelector("link[rel*='icon']")

// onBeforeMount is async, so Vue routes a rejected bundle fetch to the app's
// errorHandler. Without one, the rejection escapes and Vitest exits non-zero.
const errorHandler = vi.fn()
const mountLayout = (slots = { default: '<div class="page" />' }) =>
  mount(LoginLayout, { slots, global: { config: { errorHandler } } })

describe('login-layout.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    loadModuleTranslations.mockResolvedValue(undefined)
    constantsLocale.mockReturnValue({ some_key: 'Some value' })
    holder.branding.companyFavicon = null
    document.head.innerHTML = ''
    delete window.globallyLocaleLoaded
  })

  afterEach(() => vi.useRealTimers())

  describe('holding the page back until translations land', () => {
    it('renders nothing of the page while the auth bundle is still loading', () => {
      loadModuleTranslations.mockReturnValue(new Promise(() => {}))
      expect(mountLayout().find('.page').exists()).toBe(false)
    })

    it('renders the page once the bundle has loaded', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      expect(wrapper.find('.page').exists()).toBe(true)
    })

    it('loads the auth bundle for the current locale', async () => {
      mountLayout()
      await flushPromises()
      expect(loadModuleTranslations).toHaveBeenCalledWith('auth-module', 'en')
    })

    it('falls back to english when i18n reports no locale', async () => {
      const i18n = (await import('@/i18n')).default
      i18n.global.locale.value = ''
      mountLayout()
      await flushPromises()
      expect(loadModuleTranslations).toHaveBeenCalledWith('auth-module', 'en')
      i18n.global.locale.value = 'en'
    })

    it('keeps the page hidden when the bundle request fails outright', async () => {
      loadModuleTranslations.mockRejectedValueOnce(new Error('offline'))
      const wrapper = mountLayout()
      await flushPromises()
      // The rejection aborts onBeforeMount, so translationsLoaded never flips.
      expect(wrapper.find('.page').exists()).toBe(false)
      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'offline' }),
        expect.anything(),
        expect.anything()
      )
    })
  })

  describe('the constants fallback', () => {
    it('merges the bundled strings when the server never delivered any', async () => {
      mountLayout()
      await flushPromises()
      vi.advanceTimersByTime(100)
      expect(mergeLocaleMessage).toHaveBeenCalledWith('en', { some_key: 'Some value' })
    })

    it('leaves the server strings alone when they did arrive', async () => {
      window.globallyLocaleLoaded = true
      mountLayout()
      await flushPromises()
      vi.advanceTimersByTime(100)
      expect(mergeLocaleMessage).not.toHaveBeenCalled()
    })

    it('waits before deciding, so a late arrival still wins', async () => {
      mountLayout()
      await flushPromises()
      window.globallyLocaleLoaded = true
      vi.advanceTimersByTime(100)
      expect(mergeLocaleMessage).not.toHaveBeenCalled()
    })
  })

  describe('the tenant favicon', () => {
    it('creates the icon link when the page has none', async () => {
      holder.branding.companyFavicon = 'https://cdn.test/acme.ico'
      mountLayout()
      await flushPromises()
      expect(iconLink().href).toBe('https://cdn.test/acme.ico')
      expect(iconLink().rel).toBe('shortcut icon')
      expect(iconLink().type).toBe('image/x-icon')
    })

    it('reuses the existing icon link rather than stacking up new ones', async () => {
      const existing = document.createElement('link')
      existing.rel = 'icon'
      document.head.appendChild(existing)
      holder.branding.companyFavicon = 'https://cdn.test/acme.ico'
      mountLayout()
      await flushPromises()
      expect(document.querySelectorAll("link[rel*='icon']")).toHaveLength(1)
      expect(existing.href).toBe('https://cdn.test/acme.ico')
    })

    it('leaves the page icon alone when the tenant has no favicon', async () => {
      mountLayout()
      await flushPromises()
      expect(iconLink()).toBeNull()
    })

    it('updates the icon when the tenant branding changes later', async () => {
      const wrapper = mountLayout()
      await flushPromises()
      holder.branding.companyFavicon = 'https://cdn.test/later.ico'
      await wrapper.vm.$nextTick()
      expect(iconLink().href).toBe('https://cdn.test/later.ico')
    })
  })

  it('renders under the support-portal theme', async () => {
    const wrapper = mountLayout()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoThemeComponent' }).attributes('portal')).toBe(
      'support-portal'
    )
  })
})
