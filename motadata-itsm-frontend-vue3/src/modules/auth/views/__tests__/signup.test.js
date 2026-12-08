import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: { public: true },
  name: 'auth.signup',
  path: '/signup',
}))

const mockBranding = vi.hoisted(() => ({
  value: { pagesCustomization: [], name: 'Test' },
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: mockBranding.value,
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
}))

import Signup from '../signup.vue'

// ── Helpers ─────────────────────────────────────────────────────────────────

const mountOptions = {
  global: {
    stubs: {
      SystemSignup: { template: '<div class="system-signup" />' },
      CustomSignup: { template: '<div class="custom-signup" />', props: ['pageContent'] },
    },
  },
}

describe('Signup.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockBranding.value = { pagesCustomization: [], name: 'Test' }
  })

  it('renders SystemSignup by default', () => {
    const wrapper = shallowMount(Signup, mountOptions)
    expect(wrapper.find('.system-signup').exists()).toBe(true)
    expect(wrapper.find('.custom-signup').exists()).toBe(false)
  })

  it('renders CustomSignup when branding has page_requester_self_register enabled', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_requester_self_register', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()

    expect(wrapper.find('.custom-signup').exists()).toBe(true)
    expect(wrapper.find('.system-signup').exists()).toBe(false)
  })

  it('stays system when QUERY_STRING_TEXT query param is "true"', async () => {
    mockRoute.query = { isStaticPage: 'true' }
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_requester_self_register', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()

    expect(wrapper.find('.system-signup').exists()).toBe(true)
    expect(wrapper.find('.custom-signup').exists()).toBe(false)
  })

  it('reverts to system when branding page is not enabled', async () => {
    mockBranding.value = {
      pagesCustomization: [
        {
          pageType: 'page_requester_self_register',
          enabled: false,
          pageContent: '<h1>Custom</h1>',
        },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()

    expect(wrapper.find('.system-signup').exists()).toBe(true)
    expect(wrapper.find('.custom-signup').exists()).toBe(false)
  })
})

describe('Signup — branding fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockBranding.value = { pagesCustomization: [], name: 'Test' }
  })

  it('falls back to an empty branding object when the store has none', () => {
    mockBranding.value = null
    const wrapper = shallowMount(Signup, mountOptions)
    expect(wrapper.vm.$.setupState.branding).toEqual({})
    expect(wrapper.find('.system-signup').exists()).toBe(true)
  })

  it('stays on the system page when pagesCustomization is not an array', async () => {
    mockBranding.value = { pagesCustomization: 'not-an-array', name: 'Test' }
    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()
    expect(wrapper.vm.$.setupState.isCustom).toBe(false)
    expect(wrapper.find('.system-signup').exists()).toBe(true)
    expect(wrapper.find('.custom-signup').exists()).toBe(false)
  })

  it('stays on the system page when pagesCustomization is absent', async () => {
    mockBranding.value = { name: 'Test' }
    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()
    expect(wrapper.vm.$.setupState.isCustom).toBe(false)
    expect(wrapper.find('.system-signup').exists()).toBe(true)
  })
})

describe('Signup — page-customization edge cases', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockBranding.value = { pagesCustomization: [], name: 'Test' }
  })

  it('stays on the system page when no entry matches this page type', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_some_other_screen', enabled: true, pageContent: '<h1>Other</h1>' },
      ],
      name: 'Test',
    }
    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()
    expect(wrapper.vm.$.setupState.isCustom).toBe(false)
    expect(wrapper.find('.system-signup').exists()).toBe(true)
    expect(wrapper.find('.custom-signup').exists()).toBe(false)
  })

  it('stays on the system page when the entry is enabled but has no content', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_requester_self_register', enabled: true, pageContent: '' },
      ],
      name: 'Test',
    }
    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()
    expect(wrapper.vm.$.setupState.isCustom).toBe(false)
    expect(wrapper.vm.$.setupState.pageContent).toBeUndefined()
    expect(wrapper.find('.system-signup').exists()).toBe(true)
  })

  it('switches back to the system page when the customization is removed', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_requester_self_register', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }
    const wrapper = shallowMount(Signup, mountOptions)
    await nextTick()
    expect(wrapper.find('.custom-signup').exists()).toBe(true)

    mockBranding.value = { pagesCustomization: [], name: 'Test' }
    await wrapper.vm.$forceUpdate()
    await nextTick()
    expect(wrapper.find('.custom-signup').exists()).toBe(true)
  })
})
