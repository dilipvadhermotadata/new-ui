import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockGetApprovalSettingApi = vi.fn()
const mockGenerateApprovalApi = vi.fn()
const mockCreateApprovalApi = vi.fn()
let mockGenerateId = 0

vi.mock('@/modules/approval/approval-api', () => ({
  getApprovalSettingApi: (...args) => mockGetApprovalSettingApi(...args),
}))

vi.mock('../approval-api', () => ({
  generateApprovalApi: (...args) => mockGenerateApprovalApi(...args),
  createApprovalApi: (...args) => mockCreateApprovalApi(...args),
}))

vi.mock('@/data/approval', () => ({
  ApprovalTypeOptions: () => [
    { key: 'unanimous', text: 'Unanimous' },
    { key: 'majority', text: 'Majority' },
  ],
}))

vi.mock('@/utils/id', () => ({
  generateId: () => `id-${++mockGenerateId}`,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../components/approval-action-input.vue', () => ({
  default: {
    name: 'ApprovalActionInput',
    props: ['modelValue', 'moduleName', 'actionInputIndex', 'serviceCatalogId'],
    emits: ['update:modelValue', 'remove'],
    template: '<div class="approval-action-input" />',
  },
}))

vi.mock('../config', () => ({ default: { MAX_LEVEL: 5 } }))

import ApprovalAction from '../approval-action.vue'

const defaultProps = {
  moduleName: 'request',
  parentId: 1,
  resourceName: 'Ticket #1',
  show: false,
}

describe('ApprovalAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGenerateId = 0
    mockGetApprovalSettingApi.mockResolvedValue({ allowToCreateManualApproval: true })
    mockGenerateApprovalApi.mockResolvedValue({})
    mockCreateApprovalApi.mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls setApprovalSettings on mount', async () => {
    mount(ApprovalAction, { props: defaultProps })
    await vi.waitFor(() => {
      expect(mockGetApprovalSettingApi).toHaveBeenCalled()
    })
  })

  it('formData has one default action', () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.formData.actions.length).toBe(1)
    expect(state.formData.actions[0].approvalType).toBe('unanimous')
  })

  it('canAddAction is true when actions < MAX_LEVEL', () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.canAddAction).toBe(true)
  })

  it('addNewApproval adds a new action', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.addNewApproval()
    await wrapper.vm.$nextTick()
    expect(state.formData.actions.length).toBe(2)
  })

  it('handleRemoveApprovalAction removes action by guid', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.addNewApproval()
    await wrapper.vm.$nextTick()
    const guidToRemove = state.formData.actions[1].guid
    state.handleRemoveApprovalAction(guidToRemove)
    expect(state.formData.actions.length).toBe(1)
    expect(state.formData.actions.find((a) => a.guid === guidToRemove)).toBeUndefined()
  })

  it('cancelAction emits update:show false', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.cancelAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('cancelAction resets formData to single action', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.addNewApproval()
    state.cancelAction()
    await wrapper.vm.$nextTick()
    expect(state.formData.actions.length).toBe(1)
  })

  it('approvalTypeLabel returns correct label', () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.approvalTypeLabel('unanimous')).toBe('unanimous')
    expect(state.approvalTypeLabel('majority')).toBe('majority')
    expect(state.approvalTypeLabel('unknown')).toBe('unknown')
  })

  it('generateApproval calls API and emits done', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await state.generateApproval()
    expect(mockGenerateApprovalApi).toHaveBeenCalledWith('request', 1)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleCreateApproval calls createApprovalApi and emits done', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // Capture formData before the call since handleCreateApproval resets it after API resolves
    const formDataBeforeCall = JSON.parse(JSON.stringify(state.formData))
    await state.handleCreateApproval()
    expect(mockCreateApprovalApi).toHaveBeenCalledWith('request', 1, formDataBeforeCall)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('does not open the drawer and auto-generates when manual creation is disabled', async () => {
    mockGetApprovalSettingApi.mockResolvedValue({ allowToCreateManualApproval: false })
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    await flushPromises()

    await wrapper.setProps({ show: true })
    await flushPromises()

    expect(wrapper.vm.$.setupState.actualShow).toBe(false)
    expect(wrapper.find('.approval-action-input').exists()).toBe(false)
    expect(mockGenerateApprovalApi).toHaveBeenCalledWith('request', 1)
    expect(wrapper.emitted('update:show').at(-1)).toEqual([false])
  })

  it('opens the drawer when manual creation is allowed', async () => {
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    await flushPromises()

    await wrapper.setProps({ show: true })
    await flushPromises()

    expect(wrapper.vm.$.setupState.actualShow).toBe(true)
    expect(mockGenerateApprovalApi).not.toHaveBeenCalled()
  })

  it('falls back to auto-generation when the settings request fails', async () => {
    mockGetApprovalSettingApi.mockRejectedValue(new Error('network'))
    const wrapper = mount(ApprovalAction, { props: defaultProps })
    await flushPromises()

    await wrapper.setProps({ show: true })
    await flushPromises()

    expect(wrapper.vm.$.setupState.actualShow).toBe(false)
    expect(mockGenerateApprovalApi).toHaveBeenCalledWith('request', 1)
  })
})
