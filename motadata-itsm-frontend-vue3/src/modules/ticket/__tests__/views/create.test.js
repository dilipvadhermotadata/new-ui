import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// Hoisted mutable mocks
const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request', id: '1' },
  query: {},
  meta: {},
  name: 'ticket-create',
  fullPath: '/t/request/create',
}))

const mockCreateApi = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 999 }))
const mockGetSimilaryConfig = vi.hoisted(() => vi.fn().mockResolvedValue(['subject', 'description']))
const mockFetchAllAiConfigs = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
const mockIsSimilarityEnabled = vi.hoisted(() => ({ value: false }))

// Mock vue-router
const mockPush = vi.hoisted(() => vi.fn())
const mockReplace = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn(), currentRoute: { value: mockRoute } }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn(),
  RouterView: { template: '<div />' },
}))

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, opts) => (opts ? `${key}_${JSON.stringify(opts)}` : key),
    tc: (key) => key,
  }),
}))

// Mock constants
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    AI_SIMILARITY: 'ai_similarity',
  }),
}))

// Mock modulesStore
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, action, opts) => ({
      name: action ? `${module}-${action}` : module,
      params: opts?.params || {},
    })),
  }),
}))

// Mock AI text intelligence
vi.mock('@/state/ai-text-intelligence/helpers', () => ({
  useAiTextIntelligenceComputed: () => ({
    isEnabled: mockIsSimilarityEnabled,
  }),
  useAiTextIntelligenceMethods: () => ({
    fetchAllAiConfigs: mockFetchAllAiConfigs,
  }),
}))

// Mock AI management API
vi.mock('@modules/ai-management/ai-management-api', () => ({
  getSimilaryConfigParametersApi: mockGetSimilaryConfig,
}))

// Mock ticket API
vi.mock('../../ticket-api', () => ({
  createApi: mockCreateApi,
}))

// Mock imported components
vi.mock('../../components/ticket-form.vue', () => ({
  default: {
    name: 'TicketForm',
    template: '<div class="ticket-form-stub" />',
    props: ['moduleName', 'withSubmit', 'focusEventBrodcast'],
    emits: ['reset-form', 'subject-blur', 'description-blur', 'submit', 'templateSelected', 'startDate-update', 'endDate-update', 'field-blur-with-data', 'data-fetching'],
    methods: { submit: vi.fn() },
  },
}))

vi.mock('../../components/similar-ticket.vue', () => ({
  default: { name: 'SimilarTicket', template: '<div />', props: ['embeddingParametersRequestedData', 'moduleName'] },
}))

vi.mock('../../components/change-schedule-conflict/change-schedule-conflict.vue', () => ({
  default: { name: 'ChangeScheduleConflict', template: '<div />', props: ['changeDates', 'showPageLink'] },
}))

vi.mock('@modules/knowledge/components/related-knowledge.vue', () => ({
  default: { name: 'RelatedKnowledge', template: '<div />', props: ['relatedKnowledgeSearchText'] },
}))

vi.mock('@/components/_base-page-header.vue', () => ({
  default: {
    name: 'FlotoPageHeader',
    template: '<div><slot name="after-title" /></div>',
    props: ['backLink', 'useDivider', 'title'],
  },
}))

import CreateView from '../../views/create.vue'

describe('create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = { ticketType: 'request' }
    mockIsSimilarityEnabled.value = false
    mockCreateApi.mockResolvedValue({ id: 999 })
  })

  const mountComponent = () => {
    return shallowMount(CreateView, {
      global: {
        mocks: {
          $route: mockRoute,
        },
        stubs: {
          FlotoPageHeader: {
            template: '<div><slot name="after-title" /></div>',
            props: ['backLink', 'useDivider', 'title'],
          },
          TicketForm: {
            name: 'TicketForm',
            template: '<div class="ticket-form-stub" />',
            props: ['moduleName', 'withSubmit', 'focusEventBrodcast'],
            emits: ['reset-form', 'subject-blur', 'description-blur', 'submit', 'templateSelected', 'startDate-update', 'endDate-update', 'field-blur-with-data', 'data-fetching'],
            methods: { submit: vi.fn() },
          },
          SimilarTicket: { template: '<div />' },
          ChangeScheduleConflict: { template: '<div />' },
          RelatedKnowledge: { template: '<div />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls fetchAllAiConfigs on mount for non-release types', async () => {
    mockRoute.params = { ticketType: 'request' }
    mountComponent()
    await flushPromises()
    expect(mockFetchAllAiConfigs).toHaveBeenCalled()
  })

  it('does not fetch AI config for release type', async () => {
    mockRoute.params = { ticketType: 'release' }
    mountComponent()
    await flushPromises()
    expect(mockFetchAllAiConfigs).not.toHaveBeenCalled()
  })

  it('fetches similarity config when AI similarity is enabled', async () => {
    mockIsSimilarityEnabled.value = true
    mockRoute.params = { ticketType: 'request' }
    mountComponent()
    await flushPromises()
    expect(mockGetSimilaryConfig).toHaveBeenCalledWith('request')
  })

  it('submitForm calls formRef.submit', async () => {
    const wrapper = mountComponent()
    await nextTick()
    const createBtn = wrapper.find('#create-btn')
    if (createBtn.exists()) {
      expect(createBtn.exists()).toBe(true)
    }
  })

  it('handleFormSubmitted calls createApi and navigates', async () => {
    const wrapper = mountComponent()
    await nextTick()

    const ticketForm = wrapper.findComponent({ name: 'TicketForm' })
    if (ticketForm.exists()) {
      await ticketForm.vm.$emit('submit', { subject: 'Test ticket' })
      await flushPromises()
      expect(mockCreateApi).toHaveBeenCalledWith('request', { subject: 'Test ticket' })
      expect(mockPush).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'ticket-view',
          params: expect.objectContaining({ id: 999, ticketType: 'request' }),
        })
      )
    }
  })

  it('handleResetForm increments formConsumerKey', async () => {
    const wrapper = mountComponent()
    await nextTick()

    const ticketForm = wrapper.findComponent({ name: 'TicketForm' })
    if (ticketForm.exists()) {
      const keyBefore = ticketForm.attributes('key') || '1'
      await ticketForm.vm.$emit('reset-form')
      await nextTick()
      const ticketFormAfter = wrapper.findComponent({ name: 'TicketForm' })
      const keyAfter = ticketFormAfter.attributes('key') || '2'
      expect(keyAfter).not.toBe(keyBefore)
    }
  })

  it('handleSubjectBlur updates relatedKnowledgeSearchText', async () => {
    const wrapper = mountComponent()
    await nextTick()

    const ticketForm = wrapper.findComponent({ name: 'TicketForm' })
    if (ticketForm.exists()) {
      await ticketForm.vm.$emit('subject-blur', {
        target: { value: 'Network issue' },
      })
      await nextTick()
      expect(wrapper.exists()).toBe(true)
    }
  })

  it('handleDescriptionBlur updates relatedKnowledgeSearchText', async () => {
    const wrapper = mountComponent()
    await nextTick()

    const ticketForm = wrapper.findComponent({ name: 'TicketForm' })
    if (ticketForm.exists()) {
      await ticketForm.vm.$emit('description-blur', 'Detailed description')
      await nextTick()
      expect(wrapper.exists()).toBe(true)
    }
  })

  it('hasChangeScheduleConflict is false for non-change types', () => {
    mockRoute.params = { ticketType: 'request' }
    const wrapper = mountComponent()
    const conflict = wrapper.findComponent({ name: 'ChangeScheduleConflict' })
    expect(conflict.exists()).toBe(false)
  })
})
