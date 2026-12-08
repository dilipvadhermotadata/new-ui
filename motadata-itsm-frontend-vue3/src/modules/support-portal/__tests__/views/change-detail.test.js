import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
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
  useRoute: () => ({ params: { id: 1 }, query: {}, meta: {}, name: 'change-detail' }),
}))

vi.mock('@/utils/status', () => ({
  stageConstants: { PLANNING: 'planning' },
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
    isPortalLogin: { value: true },
  }),
}))
vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    forms: { value: { change: { form: { fields: [] } } } },
  }),
  useFormMethods: () => ({
    fetchForm: vi.fn(),
  }),
}))
vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({}),
  useStatusMethods: () => ({
    findStatus: vi.fn(() => ({ id: 1 })),
    findStatusFromId: vi.fn(() => ({ stage: 'planning' })),
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/task/task-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/worklog/worklog-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/email-notification/email-notification-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  default: { template: '<div />' },
}))
const mockGetRelationCountApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: (...args) => mockGetRelationCountApi(...args),
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { template: '<div />', methods: { closeForm: vi.fn() } },
}))
const mockGetChangeDetailsApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 1, statusId: 1, subject: 'Test' })
)
vi.mock('../../support-portal-api', () => ({
  getChangeDetailsApi: (...args) => mockGetChangeDetailsApi(...args),
}))

const mockSearchResourceDigitalSignaturesApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ items: [] })
)
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: (...args) => mockSearchResourceDigitalSignaturesApi(...args),
}))

vi.mock('@/components/signature/signature-container.vue', () => ({
  default: { template: '<div />' },
}))

const mockSupportPortalConfig = vi.hoisted(() => ({ allowSignatureTab: false }))
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToAccestTicketSignatureTab: {
      get value() {
        return mockSupportPortalConfig.allowSignatureTab
      },
    },
    allowRequesterToAccestTicketApprovalTab: { value: true },
  }),
}))
vi.mock('@/modules/ticket/components/change-activity-tab.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/components/change-stages-container/change-stage-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/components/helpers/change-stage-tabs', () => ({
  getDisabledTabsForStage: vi.fn(() => []),
}))
const mockGetGlobalUserApi = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 7, name: 'R' }))
vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: (...args) => mockGetGlobalUserApi(...args),
}))
const mockUpdateApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/modules/ticket/ticket-api', () => ({
  updateApi: (...args) => mockUpdateApi(...args),
}))
vi.mock('@/components/providers/suggested-field-value-provider.vue', () => ({
  default: { template: '<div><slot /></div>' },
}))
vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn(() => 'icon'),
}))
vi.mock('@/constants', () => ({
  default: {
    CHANGE: 'change',
    REQUEST: 'request',
    PROJECT: 'project',
    TASK: 'task',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, o) => ({ name: `${m}.${n}`, ...o })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

import ChangeDetail from '../../views/change-detail.vue'

const skeletonProps = (loader) =>
  loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps

describe('ChangeDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSupportPortalConfig.allowSignatureTab = false
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = ({ provide = {}, ...options } = {}) => {
    return shallowMount(ChangeDetail, {
      global: {
        plugins: [createPinia()],
        provide,
        stubs: {
          FlotoContentLoader: {
            name: 'FlotoContentLoader',
            template: '<div><slot /></div>',
            props: ['loading'],
          },
          FlotoBackButton: { template: '<div />', props: ['to'] },
          FlotoLoadError: { template: '<div />' },
          SuggestedFieldValuesProvider: { template: '<div><slot /></div>' },
          DetailView: {
            template:
              '<div><slot /><slot name="before-title" /><slot name="actions" /><slot name="additional-fields" /></div>',
          },
          ChangeStagesContainer: { template: '<div />' },
          ChangeFormConsumer: { template: '<div />' },
          NoteRules: { template: '<div />' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          MDivider: { template: '<hr />' },
          MAffix: { template: '<div><slot /></div>' },
          MTab: { template: '<div><slot /></div>' },
          MTabPane: { template: '<div><slot /><slot name="tab" /></div>' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const loader = mountComponent().findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    expect(skeletonProps(loader)).toEqual({
      description: true,
      body: 'conversation',
      navigation: false,
    })
  })

  it('has correct component name', () => {
    expect(ChangeDetail.name || ChangeDetail.__name).toBe('ChangeDetailView')
  })

  describe('getTicket', () => {
    it('sets loading to false after fetch', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.loading).toBe(false)
    })

    it('sets changeStage from status methods', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      // findStatusFromId returns { stage: 'planning' }
      expect(wrapper.vm.changeStage).toBe('planning')
    })
  })

  describe('refreshTicket', () => {
    it('increments tabsRerenderCount when active tab is in reRenderTabs', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.activeTabKey = 'work'
      const before = wrapper.vm.tabsRerenderCount
      await wrapper.vm.refreshTicket(['work'])
      expect(wrapper.vm.tabsRerenderCount).toBe(before + 1)
    })

    it('does not increment tabsRerenderCount for non-matching tabs', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.activeTabKey = 'work'
      const before = wrapper.vm.tabsRerenderCount
      await wrapper.vm.refreshTicket(['task'])
      expect(wrapper.vm.tabsRerenderCount).toBe(before)
    })

    it('returns a promise', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const result = wrapper.vm.refreshTicket()
      expect(result).toBeInstanceOf(Promise)
      await result
    })
  })

  describe('handleUpdate', () => {
    it('calls updateApi when change has keys', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1 }
      await wrapper.vm.handleUpdate({ subject: 'New Subject' })
      expect(mockUpdateApi).toHaveBeenCalledWith(
        'change',
        expect.objectContaining({ id: 1, subject: 'New Subject' }),
        true
      )
    })

    it('returns a promise when change is empty (delegates to refreshTicket)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const result = wrapper.vm.handleUpdate({})
      expect(result).toBeInstanceOf(Promise)
      await result
    })
  })

  describe('refreshPage', () => {
    it('resets activeTabKey to change_activity', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.activeTabKey = 'work'
      mockGetChangeDetailsApi.mockResolvedValueOnce({ id: 1, statusId: 1 })
      await wrapper.vm.refreshPage()
      expect(wrapper.vm.activeTabKey).toBe('change_activity')
    })
  })

  describe('handleRelationCount', () => {
    it('resets relationCount and fetches relation module count', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.relationCount = 5
      await wrapper.vm.handleRelationCount()
      expect(wrapper.vm.relationCount).toBe(0)
    })
  })

  describe('handleRelationRemoved', () => {
    it('resets relationCount and re-fetches', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.relationCount = 3
      await wrapper.vm.handleRelationRemoved()
      expect(wrapper.vm.relationCount).toBe(0)
    })
  })

  describe('setTabs', () => {
    it('populates allowedTabs with default tabs', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.setTabs()
      expect(wrapper.vm.allowedTabs.length).toBeGreaterThan(0)
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('change_activity')
      expect(tabIds).toContain('work')
      expect(tabIds).toContain('task')
    })

    it('filters out approval tab when pre_approved and showApprovalTab is false', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = {
        id: 1,
        statusId: 1,
        approvalStatus: 'pre_approved',
        showApprovalTab: false,
      }
      wrapper.vm.setTabs()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('approval')
    })

    it('keeps approval tab when showApprovalTab is true', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = {
        id: 1,
        statusId: 1,
        approvalStatus: 'pre_approved',
        showApprovalTab: true,
      }
      wrapper.vm.setTabs()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('approval')
    })
  })

  describe('computed: tabComponent', () => {
    it('returns the component for the active tab', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.setTabs()
      wrapper.vm.activeTabKey = 'change_activity'
      expect(wrapper.vm.tabComponent).toBeDefined()
    })

    it('returns undefined for unknown tab', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.setTabs()
      wrapper.vm.activeTabKey = 'nonexistent_tab'
      expect(wrapper.vm.tabComponent).toBeUndefined()
    })
  })

  describe('computed: tabComponentProps', () => {
    it('returns props for the active tab', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.setTabs()
      wrapper.vm.activeTabKey = 'work'
      expect(wrapper.vm.tabComponentProps).toEqual(
        expect.objectContaining({
          stickySearch: true,
        })
      )
    })

    it('returns empty object for unknown tab', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.setTabs()
      wrapper.vm.activeTabKey = 'nonexistent'
      expect(wrapper.vm.tabComponentProps).toEqual({})
    })

    it('renders the relation tab read-only for the requester', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.relationCount = 2
      wrapper.vm.setTabs()
      wrapper.vm.activeTabKey = 'relation'
      expect(wrapper.vm.tabComponentProps).toEqual(expect.objectContaining({ disabled: true }))
    })
  })

  describe('tabs hidden by form rules', () => {
    const mountWithRules = (fieldRulesState) =>
      mountComponent({
        provide: {
          formRulesContext: {
            fieldRulesState,
            hasTicketFormRules: true,
            executeFormRules: vi.fn(),
          },
        },
      })

    it('works without a form rules provider', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.setTabs()
      expect(wrapper.vm.visibleTabs.map((t) => t.id)).toEqual(
        wrapper.vm.allowedTabs.map((t) => t.id)
      )
    })

    it('drops hidden tabs from the visible list', async () => {
      const wrapper = mountWithRules({ task: { hide: true }, work_log: { hide: true } })
      await flushPromises()
      wrapper.vm.setTabs()
      const ids = wrapper.vm.visibleTabs.map((t) => t.id)
      expect(ids).not.toContain('task')
      expect(ids).not.toContain('work_log')
      expect(ids).toContain('change_activity')
    })

    it('moves off the active tab once a rule hides it', async () => {
      const wrapper = mountWithRules({ change_activity: { hide: true } })
      await flushPromises()
      wrapper.vm.setTabs()
      await flushPromises()
      expect(wrapper.vm.activeTabKey).toBe('work')
      expect(wrapper.vm.tabComponentProps).toEqual(expect.objectContaining({ stickySearch: true }))
    })

    it('refreshPage lands on the first visible tab when Activity is hidden', async () => {
      const wrapper = mountWithRules({ change_activity: { hide: true } })
      await flushPromises()
      wrapper.vm.setTabs()
      await flushPromises()
      wrapper.vm.activeTabKey = 'task'
      mockGetChangeDetailsApi.mockResolvedValueOnce({ id: 1, statusId: 1 })
      await wrapper.vm.refreshPage()
      expect(wrapper.vm.activeTabKey).toBe(wrapper.vm.visibleTabs[0].id)
      expect(wrapper.vm.activeTabKey).not.toBe('change_activity')
    })

    it('ignores rule state when the module has no form rules', async () => {
      const wrapper = mountComponent({
        provide: { formRulesContext: { fieldRulesState: { task: { hide: true } } } },
      })
      await flushPromises()
      wrapper.vm.setTabs()
      expect(wrapper.vm.visibleTabs.map((t) => t.id)).toContain('task')
    })

    it('executes load rules for the loaded change with its requester', async () => {
      const executeFormRules = vi.fn()
      const wrapper = mountComponent({
        provide: {
          formRulesContext: { fieldRulesState: {}, hasTicketFormRules: true, executeFormRules },
        },
      })
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1, requesterId: 7 }
      await flushPromises()
      expect(mockGetGlobalUserApi).toHaveBeenCalledWith(7, { archived: true })
      expect(executeFormRules).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, requesterId: 7 }),
        expect.objectContaining({
          eventType: 'on_form_load',
          executionTypes: ['on_create_and_update', 'on_update'],
          requesterDetails: { id: 7, name: 'R' },
        })
      )
    })

    it('does not execute rules when the module has no form rules', async () => {
      const executeFormRules = vi.fn()
      const wrapper = mountComponent({
        provide: { formRulesContext: { fieldRulesState: {}, executeFormRules } },
      })
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1, requesterId: 7 }
      await flushPromises()
      expect(executeFormRules).not.toHaveBeenCalled()
    })

    it('passes rule state to the Planning tab for Impact / Rollout / Backout sections', async () => {
      const wrapper = mountWithRules({ impact: { hide: true } })
      await flushPromises()
      wrapper.vm.setTabs()
      const planning = wrapper.vm.allowedTabs.find((t) => t.id === 'change_activity')
      expect(planning.componentProps.singleFieldRulesStateFn('impact')).toEqual({ hide: true })
      expect(planning.componentProps.singleFieldRulesStateFn('backoutPlan')).toEqual({})
    })
  })

  describe('refreshTicket - approval tab switching', () => {
    it('keeps approval tab when resource has pending approval status', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1, showApprovalTab: true, approvalStatus: 'pending' }
      wrapper.vm.setTabs()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('approval')
    })

    it('does not switch to approval when approval tab is filtered out', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.activeTabKey = 'work'
      mockGetChangeDetailsApi.mockResolvedValueOnce({
        id: 1,
        statusId: 1,
        approvalStatus: 'pre_approved',
        showApprovalTab: false,
      })
      await wrapper.vm.refreshTicket(['approval'])
      expect(wrapper.vm.activeTabKey).toBe('work')
    })
  })

  describe('refreshTicket - without reRenderTabs', () => {
    it('does not increment tabsRerenderCount when reRenderTabs is undefined', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const before = wrapper.vm.tabsRerenderCount
      mockGetChangeDetailsApi.mockResolvedValueOnce({ id: 1, statusId: 1 })
      await wrapper.vm.refreshTicket()
      expect(wrapper.vm.tabsRerenderCount).toBe(before)
    })
  })

  describe('handleUpdate - updates resource', () => {
    it('merges response data into resource', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1, subject: 'old' }
      mockUpdateApi.mockResolvedValueOnce({ subject: 'new' })
      await wrapper.vm.handleUpdate({ subject: 'new' })
      expect(wrapper.vm.resource.subject).toBe('new')
    })
  })

  describe('renderTabWithIcon', () => {
    it('returns a VNode', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const result = wrapper.vm.renderTabWithIcon('Test', 'icon-class')
      expect(result).toBeDefined()
    })
  })

  describe('setTabs with activeModule parameter', () => {
    it('passes defaultActive to relation tab componentProps', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.relationCount = 2
      wrapper.vm.setTabs('change')
      const relationTab = wrapper.vm.allowedTabs.find((t) => t.id === 'relation')
      expect(relationTab.componentProps.defaultActive).toBe('change')
    })
  })

  describe('fetchSignatureData / signature tab', () => {
    it('does not call searchResourceDigitalSignaturesApi when config flag is OFF', async () => {
      mockSupportPortalConfig.allowSignatureTab = false
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.fetchSignatureData()
      await flushPromises()
      expect(mockSearchResourceDigitalSignaturesApi).not.toHaveBeenCalled()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('adds signature tab when config flag is ON and API returns items', async () => {
      mockSupportPortalConfig.allowSignatureTab = true
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      mockSearchResourceDigitalSignaturesApi.mockResolvedValueOnce({ items: [{ id: 1 }] })
      wrapper.vm.fetchSignatureData()
      await flushPromises()
      expect(mockSearchResourceDigitalSignaturesApi).toHaveBeenCalledWith(
        'change',
        1,
        undefined,
        1,
        0
      )
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('signature')
    })

    it('does not add signature tab when config flag is ON but API returns empty items', async () => {
      mockSupportPortalConfig.allowSignatureTab = true
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      mockSearchResourceDigitalSignaturesApi.mockResolvedValueOnce({ items: [] })
      wrapper.vm.fetchSignatureData()
      await flushPromises()
      expect(mockSearchResourceDigitalSignaturesApi).toHaveBeenCalled()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('does not add signature tab and does not throw when config flag is ON but API rejects', async () => {
      mockSupportPortalConfig.allowSignatureTab = true
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      mockSearchResourceDigitalSignaturesApi.mockRejectedValueOnce(new Error('network error'))
      wrapper.vm.fetchSignatureData()
      await flushPromises()
      expect(wrapper.vm.hasSignatureData).toBe(false)
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('sets hasSignatureData to false when config flag is OFF', async () => {
      mockSupportPortalConfig.allowSignatureTab = false
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.fetchSignatureData()
      await flushPromises()
      expect(wrapper.vm.hasSignatureData).toBe(false)
    })

    it('sets hasSignatureData to false when resource has no id', async () => {
      mockSupportPortalConfig.allowSignatureTab = true
      const wrapper = mountComponent()
      await flushPromises()
      // mount loads a change with an id, which fetches once; only the id-less call matters here
      mockSearchResourceDigitalSignaturesApi.mockClear()
      wrapper.vm.resource = {}
      wrapper.vm.fetchSignatureData()
      await flushPromises()
      expect(mockSearchResourceDigitalSignaturesApi).not.toHaveBeenCalled()
      expect(wrapper.vm.hasSignatureData).toBe(false)
    })
  })
})
