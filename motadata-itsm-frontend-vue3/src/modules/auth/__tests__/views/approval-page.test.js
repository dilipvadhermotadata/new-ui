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

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@api', () => ({ default: mockApi }))

vi.mock('@state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { value: { name: 'Test' } },
    motadataCompanyLogo: { value: '/logo.png' },
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchTenantPreferences: vi.fn(),
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }),
  usePreferenceComputed: () => ({
    isSetupCompleted: { value: true },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'disabled'] },
}))

import ApprovalPage from '../../views/approval-page.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: { template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>', props: ['layout'] },
  FlotoFormItem: { template: '<div><slot /></div>', props: ['modelValue', 'rules', 'label'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoReadMore: { template: '<div><slot /></div>' },
  FlotoRichEditor: { template: '<div />', props: ['modelValue', 'disabled'] },
  FlotoAttachment: { template: '<div />', props: ['modelValue'] },
  FlotoPageHeader: { template: '<div><slot /></div>', props: ['title'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size', 'span'] },
  MCard: { template: '<div><slot /><slot name="header" /></div>', props: ['bordered'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', props: ['loading', 'type', 'variant'] },
  MDivider: { template: '<hr />' },
  Background: { template: '<div />' },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('approval-page.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockApi.get.mockResolvedValue({ name: 'Test Approval', subject: 'Test', requesterName: 'John', description: 'desc', status: 'approved' })
    mockApi.patch.mockResolvedValue({ status: 'approved' })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls updateApproval on mount when no approverId in query', async () => {
    mockRoute.query = { uarToken: 'test-token' }
    shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(mockApi.patch).toHaveBeenCalledWith(
      '/public/approver/emaillink',
      undefined,
      expect.objectContaining({ params: { uarToken: 'test-token' } })
    )
  })

  it('calls getApproval on mount when approverId is in query', async () => {
    mockRoute.query = { approverId: '123', uarToken: 'test-token' }
    shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(mockApi.get).toHaveBeenCalledWith(
      '/public/myapproval',
      expect.objectContaining({ params: { uarToken: 'test-token' } })
    )
  })

  it('shows approval form when approverId is present and not expired', async () => {
    mockRoute.query = { approverId: '123', uarToken: 'tok' }
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('Test Approval')
    expect(wrapper.text()).toContain('John')
  })

  it('shows success message after successful approval update', async () => {
    mockRoute.query = { uarToken: 'tok' }
    mockApi.patch.mockResolvedValue({ status: 'approved' })
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('status_changed_successfully')
  })

  it('shows error message when approval API fails', async () => {
    mockRoute.query = { uarToken: 'tok' }
    mockApi.patch.mockRejectedValue({ response: { data: { userMessage: 'Link expired' } } })
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('Link expired')
  })

  it('shows error when getApproval fails (link expired)', async () => {
    mockRoute.query = { approverId: '123', uarToken: 'tok' }
    mockApi.get.mockRejectedValue({ response: { data: { userMessage: 'Expired' } } })
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('Expired')
  })

  it('shows approve button for approved status', async () => {
    mockRoute.query = { approverId: '123', uarToken: 'tok' }
    mockApi.get.mockResolvedValue({ name: 'App', subject: 'Sub', requesterName: 'R', status: 'approved' })
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('approve')
  })

  it('shows reject button for non-approved status', async () => {
    mockRoute.query = { approverId: '123', uarToken: 'tok' }
    mockApi.get.mockResolvedValue({ name: 'App', subject: 'Sub', requesterName: 'R', status: 'rejected' })
    const wrapper = shallowMount(ApprovalPage, mountOptions)
    await flushPromises()
    expect(wrapper.text()).toContain('reject')
  })
})
