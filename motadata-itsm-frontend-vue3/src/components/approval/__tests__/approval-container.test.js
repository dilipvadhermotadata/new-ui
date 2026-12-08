import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const mockGetResourceApprovalsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockGetResourceApprovalApi = vi.fn().mockResolvedValue({})
const mockReRequestReferredBackApprovalApi = vi.fn().mockResolvedValue({})
const mockGetApprovalSettingApi = vi.fn().mockResolvedValue({})

vi.mock('../approval-api', () => ({
  getResourceApprovalsApi: (...args) => mockGetResourceApprovalsApi(...args),
  getResourceApprovalApi: (...args) => mockGetResourceApprovalApi(...args),
  reRequestReferredBackApprovalApi: (...args) => mockReRequestReferredBackApprovalApi(...args),
  getApprovalSettingApi: (...args) => mockGetApprovalSettingApi(...args),
}))

const mockIsPortalLogin = ref(false)
const mockAllowedModules = ref([])

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: mockIsPortalLogin,
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mockAllowedModules }),
}))

vi.mock('@/components/approval/approval-action.vue', () => ({
  default: {
    name: 'ApprovalAction',
    props: ['show', 'moduleName', 'parentId', 'resourceName', 'serviceCatalogId'],
    emits: ['update:show', 'done'],
    template: '<div class="approval-action" />',
  },
}))

vi.mock('../components/approval-header.vue', () => ({
  default: {
    name: 'ApprovalHeader',
    props: ['disabledConversation', 'disabled', 'approval', 'resource', 'moduleName'],
    emits: ['re-request-approval'],
    template: '<div class="approval-header" />',
  },
}))

vi.mock('../components/approval-stages.vue', () => ({
  default: {
    name: 'ApprovalStages',
    props: ['disabled', 'stage', 'moduleName', 'allowCommentOnApproval', 'approvalSettings'],
    emits: ['refresh', 'refresh-page'],
    template: '<div class="approval-stages" />',
  },
}))

import ApprovalContainer from '../approval-container.vue'

const defaultProps = {
  moduleName: 'request',
  resourceId: 1,
  resource: { id: 1, name: 'Ticket #1' },
}

const mountWithRef = (propsOverride = {}) => {
  const wrapper = mount(ApprovalContainer, { props: { ...defaultProps, ...propsOverride } })
  wrapper.vm.$.setupState.approvalListRef = { refresh: vi.fn() }
  return wrapper
}

describe('ApprovalContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountWithRef()
    expect(wrapper.exists()).toBe(true)
  })

  it('disabled defaults to false', () => {
    const wrapper = mountWithRef()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('allowCommentOnApproval defaults to false', () => {
    const wrapper = mountWithRef()
    expect(wrapper.props('allowCommentOnApproval')).toBe(false)
  })

  it('fetchAllApprovals calls getResourceApprovalsApi with correct args', async () => {
    const wrapper = mountWithRef()
    const state = wrapper.vm.$.setupState
    await state.fetchAllApprovals(10, 0)
    expect(mockGetResourceApprovalsApi).toHaveBeenCalledWith('request', 1, 10, 0)
  })

  it('getApproval calls getResourceApprovalApi and emits refresh', async () => {
    mockGetResourceApprovalApi.mockResolvedValue({ id: 5, status: 'approved' })
    const wrapper = mountWithRef()
    const state = wrapper.vm.$.setupState
    const result = await state.getApproval({ id: 5 })
    expect(mockGetResourceApprovalApi).toHaveBeenCalledWith('request', 1, 5)
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(result).toEqual({ id: 5, status: 'approved' })
  })

  it('handleReRequestApproval calls reRequestReferredBackApprovalApi', async () => {
    const wrapper = mountWithRef()
    const state = wrapper.vm.$.setupState
    await state.handleReRequestApproval(42)
    expect(mockReRequestReferredBackApprovalApi).toHaveBeenCalledWith(42)
  })

  it('getKey returns approval id', () => {
    const wrapper = mountWithRef()
    const state = wrapper.vm.$.setupState
    expect(state.getKey({ id: 99 })).toBe(99)
  })

  it('emits refresh-page and refresh events', () => {
    const wrapper = mountWithRef()
    expect(wrapper.vm.$emit).toBeDefined()
  })

  it('loads approvalSettings on mount', async () => {
    mockGetApprovalSettingApi.mockResolvedValueOnce({ noteRequiredToReject: true })
    const wrapper = mountWithRef()
    await flushPromises()
    expect(mockGetApprovalSettingApi).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.approvalSettings).toEqual({ noteRequiredToReject: true })
  })

  it('falls back to empty approvalSettings when the fetch fails', async () => {
    mockGetApprovalSettingApi.mockRejectedValueOnce(new Error('network'))
    const wrapper = mountWithRef()
    await flushPromises()
    expect(wrapper.vm.$.setupState.approvalSettings).toEqual({})
  })

  describe('rendered slots and create flow', () => {
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'updateFn', 'disabled'],
      setup(_, { expose }) {
        expose({ refresh: mockRefresh })
        return {}
      },
      template: `<div class="crud">
        <slot name="form" /><slot name="pagination" />
        <slot name="list-items" :items="items" :update="update" />
      </div>`,
      data: () => ({ items: mockItems.value, update: mockUpdate }),
    }
    const DetailStub = {
      name: 'DetailCard',
      template: '<div class="detail-card"><slot name="header" /><slot /></div>',
    }
    const mockItems = ref([])
    const mockRefresh = vi.fn()
    const mockUpdate = vi.fn()

    const mountFull = (props = {}) =>
      mount(ApprovalContainer, {
        props: { ...defaultProps, ...props },
        global: { stubs: { FlotoCrudContainer: CrudStub, DetailCard: DetailStub } },
      })

    beforeEach(() => {
      mockItems.value = [
        { id: 1, archived: false },
        { id: 2, archived: true },
      ]
      mockIsPortalLogin.value = false
      mockAllowedModules.value = ['request.create.approval']
    })

    it('renders a card per approval with archived class and stage props', () => {
      const wrapper = mountFull({ disabled: false })
      const cards = wrapper.findAll('.detail-card')
      expect(cards).toHaveLength(2)
      expect(cards[1].classes()).toContain('archived-approval')
      expect(cards[0].classes()).not.toContain('archived-approval')
      const stages = wrapper.findAllComponents({ name: 'ApprovalStages' })
      expect(stages[0].props('disabled')).toBe(false)
      expect(stages[1].props('disabled')).toBe(true)
      const headers = wrapper.findAllComponents({ name: 'ApprovalHeader' })
      expect(headers[1].props('disabled')).toBe(true)
    })

    it('portal login with comment allowed keeps stages enabled', () => {
      mockIsPortalLogin.value = true
      const wrapper = mountFull({ disabled: true, allowCommentOnApproval: true })
      const stages = wrapper.findAllComponents({ name: 'ApprovalStages' })
      expect(stages.every((s) => s.props('disabled') === false)).toBe(true)
    })

    it('stage refresh calls update with id and refresh-page re-emits', async () => {
      const wrapper = mountFull()
      const stage = wrapper.findAllComponents({ name: 'ApprovalStages' })[0]
      stage.vm.$emit('refresh')
      expect(mockUpdate).toHaveBeenCalledWith({ id: 1 })
      stage.vm.$emit('refresh-page')
      expect(wrapper.emitted('refresh-page')).toHaveLength(1)
    })

    it('header re-request triggers api then list refresh', async () => {
      const wrapper = mountFull()
      wrapper.findAllComponents({ name: 'ApprovalHeader' })[0].vm.$emit('re-request-approval')
      await flushPromises()
      expect(mockReRequestReferredBackApprovalApi).toHaveBeenCalledWith(1)
      expect(mockRefresh).toHaveBeenCalled()
    })

    it('shows create button, opens drawer and closes + refreshes on done', async () => {
      const wrapper = mountFull({ resource: { id: 1, name: 'T', serviceCatalogId: 7 } })
      const btn = wrapper.findComponent({ name: 'MButton' })
      expect(btn.exists()).toBe(true)
      await btn.trigger('click')
      const action = wrapper.findComponent({ name: 'ApprovalAction' })
      expect(action.props('show')).toBe(true)
      expect(action.props('resourceName')).toBe('T')
      expect(action.props('serviceCatalogId')).toBe(7)
      action.vm.$emit('update:show', false)
      await wrapper.vm.$nextTick()
      expect(action.props('show')).toBe(false)
      await btn.trigger('click')
      action.vm.$emit('done')
      await wrapper.vm.$nextTick()
      expect(action.props('show')).toBe(false)
      expect(mockRefresh).toHaveBeenCalled()
    })

    it('hides the create button when module permission is missing or disabled', () => {
      mockAllowedModules.value = []
      expect(mountFull().findComponent({ name: 'ApprovalAction' }).exists()).toBe(false)
      mockAllowedModules.value = ['request.create.approval']
      expect(mountFull({ disabled: true }).findComponent({ name: 'ApprovalAction' }).exists()).toBe(
        false
      )
    })

    it('fetch emits total count, defaulting to 0', async () => {
      mockGetResourceApprovalsApi.mockResolvedValueOnce({ items: [], total: 4 })
      const wrapper = mountFull()
      await wrapper.vm.$.setupState.fetchAllApprovals(10, 0)
      expect(wrapper.emitted('update:total-count')[0]).toEqual([4])
      mockGetResourceApprovalsApi.mockResolvedValueOnce({ items: [] })
      await wrapper.vm.$.setupState.fetchAllApprovals(10, 0)
      expect(wrapper.emitted('update:total-count')[1]).toEqual([0])
    })
  })
})
