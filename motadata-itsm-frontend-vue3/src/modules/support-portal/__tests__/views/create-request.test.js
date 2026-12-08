import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@modules/knowledge/components/related-knowledge.vue', () => ({
  default: { template: '<div />', props: ['relatedKnowledgeSearchText'] },
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  createApi: vi.fn().mockResolvedValue({ id: 1, name: 'REQ-1', requesterId: 1 }),
}))
vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { template: '<div><slot /></div>', props: ['moduleName'] },
}))
vi.mock('@ui', () => ({
  default: { install: vi.fn() },
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    APPROVAL: 'approval',
    TASK: 'task',
    PROJECT: 'project',
  }),
}))
vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => ({ getRoute: vi.fn((n) => ({ name: n })) }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Test' } },
  }),
}))
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () =>
    new Proxy({}, { get: (t, p) => (typeof p === 'symbol' ? undefined : { value: true }) }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'change', 'service_catalog', 'asset', 'cmdb'] },
  }),
}))

import CreateRequest from '../../views/create-request.vue'

describe('CreateIncident', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(CreateRequest, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          FlotoPageHeader: { template: '<div><slot /><slot name="after-title" /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
          FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
          FormRulesProvider: { template: '<div><slot /></div>', props: ['moduleName'] },
          SupportPortalTicketForm: { template: '<div />' },
          RelatedKnowledge: { template: '<div />' },
          MButton: {
            template: '<button><slot /></button>',
            props: ['loading', 'disabled', 'type'],
          },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
          MDivider: { template: '<hr />' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(CreateRequest.name || CreateRequest.__name).toBe('CreateIncident')
  })

  it('renders create button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('create')
  })

  it('renders cancel button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('cancel')
  })

  describe('submitForm', () => {
    it('calls formRef submit when ref exists', () => {
      const wrapper = mountComponent()
      const mockSubmit = vi.fn()
      wrapper.vm.formRef = { submit: mockSubmit }
      wrapper.vm.submitForm()
      expect(mockSubmit).toHaveBeenCalled()
    })

    it('does not throw when formRef is null', () => {
      const wrapper = mountComponent()
      wrapper.vm.formRef = null
      expect(() => wrapper.vm.submitForm()).not.toThrow()
    })
  })

  describe('handleResetForm', () => {
    it('increments formConsumerKey', () => {
      const wrapper = mountComponent()
      const before = wrapper.vm.formConsumerKey
      wrapper.vm.handleResetForm()
      expect(wrapper.vm.formConsumerKey).toBe(before + 1)
    })
  })

  describe('handleFormSubmitted', () => {
    it('navigates to view-request when requesterId matches user', async () => {
      const { createApi } = await import('@modules/ticket/ticket-api')
      createApi.mockResolvedValueOnce({ id: 10, name: 'REQ-10', requesterId: 1 })
      const wrapper = mountComponent()
      await wrapper.vm.handleFormSubmitted({ subject: 'Test' }, null)
      await vi.dynamicImportSettled()
      expect(mockPush).toHaveBeenCalledWith({
        name: 'support-portal.view-request',
        params: { id: 10 },
      })
      expect(wrapper.vm.creatingRequest).toBe(false)
    })

    it('navigates to my-requests when requesterId does not match user', async () => {
      const { createApi } = await import('@modules/ticket/ticket-api')
      createApi.mockResolvedValueOnce({ id: 10, name: 'REQ-10', requesterId: 999 })
      const wrapper = mountComponent()
      await wrapper.vm.handleFormSubmitted({ subject: 'Test' }, null)
      await vi.dynamicImportSettled()
      expect(mockPush).toHaveBeenCalledWith({
        name: 'support-portal.my-requests',
      })
    })

    it('calls handleRefreshCaptcha on failure', async () => {
      const { createApi } = await import('@modules/ticket/ticket-api')
      createApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountComponent()
      const mockRefresh = vi.fn()
      wrapper.vm.formRef = { handleRefreshCaptcha: mockRefresh }
      await wrapper.vm.handleFormSubmitted({ subject: 'Test' }, null)
      await vi.dynamicImportSettled()
      expect(mockRefresh).toHaveBeenCalled()
      expect(wrapper.vm.creatingRequest).toBe(false)
    })
  })

  describe('handleSubjectBlur', () => {
    it('updates relatedKnowledgeSearchText when value is long enough', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleSubjectBlur({ target: { value: 'test subject' } })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBe('test subject')
    })

    it('does not update for short values', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleSubjectBlur({ target: { value: 'a' } })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBeUndefined()
    })
  })

  describe('handleDescriptionBlur', () => {
    it('sets descriptionText in relatedKnowledgeSearchText', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleDescriptionBlur('some description content')
      expect(wrapper.vm.relatedKnowledgeSearchText.descriptionText).toBe('some description content')
    })
  })

  describe('handleTemplateSelected', () => {
    it('sets both subject and description from template data', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleTemplateSelected({
        subject: 'Template Subject',
        description: 'Template Desc',
      })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBe('Template Subject')
      expect(wrapper.vm.relatedKnowledgeSearchText.descriptionText).toBe('Template Desc')
    })

    it('handles missing subject/description in template', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleTemplateSelected({})
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBe('')
      expect(wrapper.vm.relatedKnowledgeSearchText.descriptionText).toBe('')
    })
  })

  describe('handleStartDateUpdate', () => {
    it('merges date change into changeDates', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleStartDateUpdate({ startDate: 1234 })
      expect(wrapper.vm.changeDates).toEqual({ startDate: 1234 })
    })
  })

  describe('handleEndDateUpdate', () => {
    it('merges date change into changeDates', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleEndDateUpdate({ endDate: 5678 })
      expect(wrapper.vm.changeDates).toEqual({ endDate: 5678 })
    })
  })

  describe('computed: backRoute', () => {
    it('returns my-requests route when logged in', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.backRoute).toEqual({ name: 'support-portal.my-requests' })
    })
  })

  describe('computed: hasAssetModule', () => {
    it('returns true when asset is in availableModules', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasAssetModule).toBe(true)
    })
  })
})
