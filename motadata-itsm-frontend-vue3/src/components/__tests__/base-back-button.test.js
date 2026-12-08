import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import FlotoBackButton from '../_base-back-button.vue'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
  createI18n: vi.fn(),
}))

describe('FlotoBackButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const FlotoLinkStub = {
    name: 'FlotoLink',
    template: '<a class="stub-FlotoLink" v-bind="$attrs"><slot /></a>',
    inheritAttrs: true,
  }

  const factory = (props = {}, opts = {}) =>
    shallowMount(FlotoBackButton, {
      props,
      global: {
        stubs: { FlotoLink: FlotoLinkStub },
        ...(opts.global || {}),
      },
      ...opts,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows chevron-left icon for LTR', () => {
    const wrapper = factory()
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
    expect(icon.attributes('name')).toBe('chevron-left')
  })

  it('shows chevron-right icon for RTL', async () => {
    const { useAuthStore } = await import('@/state/auth/authStore')
    const store = useAuthStore()
    store.$patch({ user: { userLanguage: 'ar-AE' } })
    expect(store.isRtl).toBe(true)

    const wrapper = factory()
    await nextTick()

    // Check the rendered HTML for the chevron direction
    expect(wrapper.html()).toContain('chevron-right')
  })

  it('has back-button class', () => {
    const wrapper = factory()
    const link = wrapper.findComponent({ name: 'FlotoLink' })
    expect(link.exists()).toBe(true)
    expect(link.classes()).toContain('back-button')
  })

  it('passes $attrs through to FlotoLink', () => {
    const wrapper = factory(
      {},
      {
        attrs: { 'data-testid': 'back-btn', to: '/home' },
      }
    )
    const link = wrapper.findComponent({ name: 'FlotoLink' })
    expect(link.attributes('data-testid')).toBe('back-btn')
    expect(link.attributes('to')).toBe('/home')
  })

  it('sets aria-label to translated back text', () => {
    const wrapper = factory()
    const link = wrapper.findComponent({ name: 'FlotoLink' })
    expect(link.attributes('aria-label')).toBe('back')
  })

  it('has id main-content on FlotoLink', () => {
    const wrapper = factory()
    const link = wrapper.findComponent({ name: 'FlotoLink' })
    expect(link.attributes('id')).toBe('main-content')
  })
})
