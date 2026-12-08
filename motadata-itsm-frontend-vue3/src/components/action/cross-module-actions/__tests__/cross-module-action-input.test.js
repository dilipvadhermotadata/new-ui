import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/workflow/workflow-api', () => ({
  getCrossModuleSupportActionsApi: vi.fn().mockResolvedValue({ actions: [] }),
}))

import { flushPromises as flush } from '@vue/test-utils'
import CrossModuleActionInput from '../cross-module-action-input.vue'
import { getCrossModuleSupportActionsApi } from '@/modules/workflow/workflow-api'

const actionListStub = {
  name: 'ActionList',
  props: [
    'modelValue',
    'crossModuleActionType',
    'actionOptions',
    'showLabels',
    'useDescription',
    'availableAssetType',
    'moduleName',
    'subModuleName',
    'parentId',
    'valueSize',
    'actionSize',
  ],
  emits: ['update:modelValue'],
  template: '<div class="action-list" />',
}

describe('CrossModuleActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCrossModuleSupportActionsApi.mockResolvedValue({ actions: [] })
  })

  const crossModuleActionTypesOptions = [
    { key: 'incident', text: 'Incident' },
    { key: 'problem', text: 'Problem' },
  ]

  const defaultProps = {
    modelValue: {},
    action: { crossModuleActionTypesOptions },
    moduleName: 'request',
  }

  const mountWrapper = (props = {}) =>
    mount(CrossModuleActionInput, {
      props: { ...defaultProps, ...props },
      global: { stubs: { ActionList: actionListStub } },
    })

  it('renders without errors', () => {
    const wrapper = mountWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('reads crossModuleActionType from modelValue', () => {
    const wrapper = mountWrapper({ modelValue: { crossModuleActionType: 'incident' } })
    const state = wrapper.vm.$.setupState
    expect(state.crossModuleActionType).toBe('incident')
  })

  it('emits update:modelValue with crossModuleActionType when set', async () => {
    const wrapper = mountWrapper()
    const state = wrapper.vm.$.setupState
    state.crossModuleActionType = 'problem'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      crossModuleActionType: 'problem',
    })
  })

  it('calls getCrossModuleSupportActionsApi when crossModuleActionType is set', async () => {
    mountWrapper({ modelValue: { crossModuleActionType: 'incident' } })
    await flushPromises()
    expect(getCrossModuleSupportActionsApi).toHaveBeenCalledWith('request', undefined, 'incident')
  })

  it('does not call getCrossModuleSupportActionsApi when crossModuleActionType is undefined', async () => {
    mountWrapper()
    await flushPromises()
    expect(getCrossModuleSupportActionsApi).not.toHaveBeenCalled()
  })

  it('does not render action section when crossModuleActionType is undefined', () => {
    const wrapper = mountWrapper()
    expect(wrapper.html()).not.toContain('workflowModule.action')
  })

  it('renders action section when crossModuleActionType is set', async () => {
    const wrapper = mountWrapper({ modelValue: { crossModuleActionType: 'incident' } })
    await flushPromises()
    expect(wrapper.html()).toContain('workflowModule.action')
  })

  it('handleActionsChange emits update:modelValue with new actions', async () => {
    const wrapper = mountWrapper({ modelValue: { crossModuleActionType: 'incident', actions: [] } })
    const state = wrapper.vm.$.setupState
    state.handleActionsChange([{ guid: 'g1', action: 'set_status' }])
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const lastEmit =
      wrapper.emitted('update:modelValue')[wrapper.emitted('update:modelValue').length - 1][0]
    expect(lastEmit.actions).toEqual([{ guid: 'g1', action: 'set_status' }])
  })

  it('selectedCrossModuleActionType computed finds matching option', () => {
    const wrapper = mountWrapper({ modelValue: { crossModuleActionType: 'problem' } })
    const state = wrapper.vm.$.setupState
    expect(state.selectedCrossModuleActionType).toMatchObject({ key: 'problem', text: 'Problem' })
  })

  it('populates childActions from API response', async () => {
    getCrossModuleSupportActionsApi.mockResolvedValue({
      actions: [{ type: 'setValue', label: 'Set Status', value: 'statusId' }],
    })
    const wrapper = mountWrapper({ modelValue: { crossModuleActionType: 'incident' } })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.actionOptions).toHaveLength(1)
  })
})
