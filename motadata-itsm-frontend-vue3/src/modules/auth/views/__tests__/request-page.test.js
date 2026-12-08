import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockApi = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
  post: vi.fn(),
}))
const mockGetStatusesApi = vi.hoisted(() => vi.fn())

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@api', () => ({ default: mockApi }))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test Portal', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@constants', () => ({ default: { REQUEST: 'request' } }))

vi.mock('@state/status/api', () => ({
  getStatusesApi: mockGetStatusesApi,
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'disabled'] },
}))

import RequestPage from '../request-page.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: { template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>', props: ['layout'] },
  FlotoFormItem: { template: '<div><slot /></div>', props: ['modelValue', 'rules', 'label'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoReadMore: { template: '<div><slot /></div>' },
  FlotoRichEditor: { template: '<div />', props: ['modelValue', 'disabled'] },
  FlotoAttachment: { template: '<div />', props: ['modelValue'] },
  FlotoPageHeader: { template: '<div>{{ title }}<slot /></div>', props: ['title'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size', 'span'] },
  MCard: { template: '<div><slot /><slot name="header" /></div>', props: ['bordered'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', props: ['loading', 'type', 'variant'] },
  MDivider: { template: '<hr />' },
  RichEditor: { template: '<div />', props: ['modelValue'] },
}

const mountOptions = {
  global: {
    stubs: globalStubs,
    mocks: {
      t: (k) => k,
      tc: (k) => k,
      $t: (k) => k,
      $tc: (k) => k,
    },
  },
}

describe('request-page.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockGetStatusesApi.mockResolvedValue([])
    mockApi.get.mockResolvedValue({ name: 'REQ-1', subject: 'Test Request', requesterName: 'Jane', description: 'desc', statusId: 1 })
    mockApi.patch.mockResolvedValue({ statusId: 2 })
  })

  it('renders without errors', () => {
    mockRoute.query = { commentRequired: 'true' }
    const wrapper = shallowMount(RequestPage, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches statuses on mount', async () => {
    mockRoute.query = { commentRequired: 'true' }
    shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(mockGetStatusesApi).toHaveBeenCalledWith('request')
  })

  it('calls getRequest when commentRequired is true', async () => {
    mockRoute.query = { commentRequired: 'true', uarToken: 'tok' }
    shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(mockApi.get).toHaveBeenCalledWith(
      '/public/request/mailaction/data',
      expect.objectContaining({ params: { uarToken: 'tok' } })
    )
  })

  it('calls getRequest then updateRequest when commentRequired is false', async () => {
    mockRoute.query = { commentRequired: 'false', uarToken: 'tok' }
    shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(mockApi.get).toHaveBeenCalled()
    expect(mockApi.patch).toHaveBeenCalledWith(
      '/public/request/emaillink',
      {},
      expect.objectContaining({ params: { uarToken: 'tok' } })
    )
  })

  it('shows request form when commentRequired is true and data loaded', async () => {
    mockRoute.query = { commentRequired: 'true', uarToken: 'tok' }
    const wrapper = shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('REQ-1')
  })

  it('shows error when getRequest fails', async () => {
    mockRoute.query = { commentRequired: 'true', uarToken: 'tok' }
    mockApi.get.mockRejectedValue({ response: { data: { userMessage: 'Token expired' } } })
    const wrapper = shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('Token expired')
  })

  it('shows error when updateRequest fails', async () => {
    mockRoute.query = { commentRequired: 'false', uarToken: 'tok' }
    mockApi.get.mockResolvedValue({ name: 'REQ-1', subject: 'S', requesterName: 'J', statusId: 1 })
    mockApi.patch.mockRejectedValue({ response: { data: { userMessage: 'Link expired' } } })
    const wrapper = shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('Link expired')
  })

  it('shows already open message when status matches open', async () => {
    mockGetStatusesApi.mockResolvedValue([{ id: 1, systemName: 'Open' }, { id: 2, systemName: 'Closed' }])
    mockRoute.query = { commentRequired: 'false', uarToken: 'tok' }
    mockApi.get.mockResolvedValue({ name: 'REQ-1', subject: 'S', requesterName: 'J', statusId: 1 })
    mockApi.patch.mockResolvedValue({ statusId: 1 })
    const wrapper = shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('request_status_already_open')
  })

  it('does not call API when no uarToken for commentRequired true', async () => {
    mockRoute.query = { commentRequired: 'true' }
    shallowMount(RequestPage, mountOptions)
    await flushPromises()
    expect(mockApi.get).not.toHaveBeenCalled()
    expect(mockApi.patch).not.toHaveBeenCalled()
  })
})
