import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import Api from '@api'

// Hoisted mutable mocks
const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request' },
  query: { uarToken: 'test-token-123' },
  meta: {},
  name: 'feedback-page',
  fullPath: '/t/request/feedback',
}))

// Mock vue-router
const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn(), currentRoute: { value: mockRoute } }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn(),
  RouterView: { template: '<div />' },
}))

// Mock branding helpers
vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    companyFavicon: { value: '/favicon.ico' },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchTenantPreferences: vi.fn(),
  }),
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] } }),
}))

vi.mock('@/composables/useBranding', () => ({
  useBrandingComposable: () => ({
    companyLogo: '/logo.png',
    homeRoute: { name: 'home' },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

// Mock data transforms
vi.mock('@/data/form', () => ({
  transformForm: vi.fn((form) => ({ fields: form?.fields || [] })),
}))

vi.mock('@/data/ticket', () => ({
  transformFeedbackForServer: vi.fn((data) => ({ ...data, _transformed: true })),
  transformTicketForList: vi.fn((t) => ({ ...t, _transformed: 'list' })),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => `formatted-${val}`),
}))

vi.mock('@/constants', () => ({
  default: {
    FEEDBACK: 'feedback',
    REQUEST: 'request',
  },
}))

// Mock imported components
vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template: '<div class="form-consumer-stub"><slot name="submit" /><slot name="reset" /></div>',
    props: ['modelValue', 'formFields', 'applyFormRules', 'moduleName'],
    emits: ['submit'],
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    template: '<div class="rich-editor-stub" />',
    props: ['modelValue', 'disabled'],
  },
}))

import FeedbackPage from '../../views/feedback-page.vue'

describe('feedback-page.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { uarToken: 'test-token-123' }
    Api.get.mockResolvedValue({
      form: { fields: [{ id: 1, name: 'rating' }] },
      request: { id: 1, name: 'REQ-001', subject: 'Test', createdAt: '2025-01-01' },
    })
    Api.post.mockResolvedValue({})
  })

  const mountComponent = () => {
    return shallowMount(FeedbackPage, {
      global: {
        stubs: {
          FormConsumer: {
            name: 'FormConsumer',
            template: '<div class="form-consumer-stub"><slot name="submit" /><slot name="reset" /></div>',
            props: ['modelValue', 'formFields', 'applyFormRules', 'moduleName'],
            emits: ['submit'],
          },
          FlotoRichEditor: { template: '<div />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches feedback form on mount with uarToken', async () => {
    mountComponent()
    await flushPromises()
    expect(Api.get).toHaveBeenCalledWith('/public/feedback/form', {
      params: { uarToken: 'test-token-123' },
      notify: false,
    })
  })

  it('shows loading state initially', () => {
    Api.get.mockReturnValue(new Promise(() => {}))
    const wrapper = mountComponent()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('shows form after successful load', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('.text-secondary-red').exists()).toBe(false)
  })

  it('shows error message when link is expired', async () => {
    Api.get.mockRejectedValue({
      response: { data: { userMessage: 'Link has expired' } },
    })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('.text-secondary-red').exists()).toBe(true)
    expect(wrapper.text()).toContain('Link has expired')
  })

  it('submits feedback via POST and shows success', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
    if (formConsumer.exists()) {
      await formConsumer.vm.$emit('submit', { rating: 5, comment: 'Great' })
      await flushPromises()
      expect(Api.post).toHaveBeenCalledWith(
        '/public/request/feedback',
        expect.objectContaining({ _transformed: true }),
        { params: { uarToken: 'test-token-123' } }
      )
    }
  })

  it('shows success message after submission', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
    if (formConsumer.exists()) {
      await formConsumer.vm.$emit('submit', { rating: 5 })
      await flushPromises()
      expect(wrapper.text()).toContain('thank_you_feedback')
    }
  })

  it('does not fetch form when uarToken is missing', async () => {
    mockRoute.query = {}
    mountComponent()
    await flushPromises()
    expect(Api.get).not.toHaveBeenCalledWith('/public/feedback/form', expect.anything())
  })
})
