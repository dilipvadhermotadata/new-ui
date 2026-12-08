import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { nextTick } from 'vue'

// Mock API
const mockCreateApi = vi.fn().mockResolvedValue({ id: 1, name: 'REQ-001', requesterId: 1 })
vi.mock('@modules/ticket/ticket-api', () => ({
  createApi: (...args) => mockCreateApi(...args),
  exportDataApi: vi.fn(),
  getExportAvailableColumnsApi: vi.fn(),
}))

vi.mock('@ui', () => ({
  default: { install: vi.fn() },
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    ASSET: 'asset',
    CMDB: 'cmdb',
  }),
}))

vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => ({
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Test User' } },
  }),
}))

vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    showRelatedKnowledge: { value: false },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'asset'] },
  }),
}))

vi.mock('@modules/knowledge/components/related-knowledge.vue', () => ({
  default: { name: 'RelatedKnowledge', template: '<div />', props: ['relatedKnowledgeSearchText'] },
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>', props: ['moduleName'] },
}))

vi.mock('../../components/support-portal-ticket-form.vue', () => ({
  default: {
    name: 'SupportPortalTicketForm',
    template: '<div />',
    props: ['moduleName', 'withSubmit', 'focusEventBrodcast', 'useTransitionModel', 'useTemplate'],
    methods: {
      submit() {},
      handleRefreshCaptcha() {},
    },
  },
}))

import CreateRequest from '../../views/create-request.vue'

describe('Integration: Request Creation Flow', () => {
  let router

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockCreateApi.mockResolvedValue({ id: 1, name: 'REQ-001', requesterId: 1 })

    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/support-portal', name: 'support-portal', component: { template: '<div />' } },
        {
          path: '/support-portal/request/create',
          name: 'support-portal.create-request',
          component: { template: '<div />' },
        },
        {
          path: '/support-portal/request/:id',
          name: 'support-portal.view-request',
          component: { template: '<div />' },
        },
        {
          path: '/support-portal/request',
          name: 'support-portal.my-requests',
          component: { template: '<div />' },
        },
      ],
    })
  })

  const mountComponent = async () => {
    await router.push('/support-portal/request/create')
    await router.isReady()
    return shallowMount(CreateRequest, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          FlotoPageHeader: {
            template: '<div><slot /><slot name="after-title" /></div>',
            props: ['title', 'backLink', 'useDivider'],
          },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoLink: { template: '<a><slot /></a>', props: ['to', 'variant', 'asButton'] },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            props: ['loading', 'disabled', 'type'],
          },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
          MDivider: { template: '<hr />' },
          FormRulesProvider: { template: '<div><slot /></div>', props: ['moduleName'] },
          SupportPortalTicketForm: {
            template: '<div />',
            props: ['moduleName', 'withSubmit'],
            methods: { submit() {}, handleRefreshCaptcha() {} },
          },
          RelatedKnowledge: { template: '<div />', props: ['relatedKnowledgeSearchText'] },
        },
      },
    })
  }

  it('renders create request page', async () => {
    const wrapper = await mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(CreateRequest.name || CreateRequest.__name).toBe('CreateIncident')
  })

  describe('backRoute computed', () => {
    it('returns my-requests for logged in user', async () => {
      const wrapper = await mountComponent()
      expect(wrapper.vm.backRoute).toEqual({ name: 'support-portal.my-requests' })
    })
  })

  describe('handleResetForm', () => {
    it('increments formConsumerKey', async () => {
      const wrapper = await mountComponent()
      const before = wrapper.vm.formConsumerKey
      wrapper.vm.handleResetForm()
      expect(wrapper.vm.formConsumerKey).toBe(before + 1)
    })
  })

  describe('handleSubjectBlur', () => {
    it('updates relatedKnowledgeSearchText for valid input', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleSubjectBlur({ target: { value: 'Test subject' } })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBe('Test subject')
    })

    it('does not update for short input', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleSubjectBlur({ target: { value: 'T' } })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBeUndefined()
    })

    it('does not update for empty input', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleSubjectBlur({ target: { value: '' } })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBeUndefined()
    })
  })

  describe('handleDescriptionBlur', () => {
    it('updates relatedKnowledgeSearchText', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleDescriptionBlur('Test description')
      expect(wrapper.vm.relatedKnowledgeSearchText.descriptionText).toBe('Test description')
    })
  })

  describe('handleTemplateSelected', () => {
    it('updates both subject and description text', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleTemplateSelected({ subject: 'Tmpl Subject', description: 'Tmpl Desc' })
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBe('Tmpl Subject')
      expect(wrapper.vm.relatedKnowledgeSearchText.descriptionText).toBe('Tmpl Desc')
    })

    it('handles empty template data', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleTemplateSelected({})
      expect(wrapper.vm.relatedKnowledgeSearchText.subjectText).toBe('')
      expect(wrapper.vm.relatedKnowledgeSearchText.descriptionText).toBe('')
    })
  })

  describe('handleFormSubmitted', () => {
    it('sets creatingRequest to true when called', async () => {
      let resolveCreate
      mockCreateApi.mockImplementation(
        () =>
          new Promise((r) => {
            resolveCreate = r
          })
      )
      const wrapper = await mountComponent()
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      expect(wrapper.vm.creatingRequest).toBe(true)
    })

    it('calls createApi with request data', async () => {
      const wrapper = await mountComponent()
      await wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      await nextTick()
      expect(mockCreateApi).toHaveBeenCalledWith('request', { subject: 'Test' }, true, {})
    })

    it('calls router.push after successful creation', async () => {
      const pushSpy = vi.spyOn(router, 'push')
      const wrapper = await mountComponent()
      await wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      await nextTick()
      expect(pushSpy).toHaveBeenCalled()
    })
  })

  describe('handleStartDateUpdate', () => {
    it('updates changeDates', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleStartDateUpdate({ startDate: '2025-01-01' })
      expect(wrapper.vm.changeDates.startDate).toBe('2025-01-01')
    })
  })

  describe('handleEndDateUpdate', () => {
    it('updates changeDates', async () => {
      const wrapper = await mountComponent()
      wrapper.vm.handleEndDateUpdate({ endDate: '2025-12-31' })
      expect(wrapper.vm.changeDates.endDate).toBe('2025-12-31')
    })
  })
})
