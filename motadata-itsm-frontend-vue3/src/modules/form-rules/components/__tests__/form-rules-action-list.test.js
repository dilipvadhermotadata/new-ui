import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'new-guid'),
}))

vi.mock('@data/form-rules', () => ({
  actionOptions: vi.fn(() => []),
}))

vi.mock('@/components/workflow/composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: vi.fn(() => ({
    ensurePickerData: vi.fn(),
  })),
}))

vi.mock('../helpers/action-field-utils', () => ({
  getActionFields: vi.fn(() => []),
}))

vi.mock('./form-rules-action-input.vue', () => ({
  default: { name: 'ActionInput', template: '<div />', props: ['modelValue', 'actionKeys', 'moduleName'] },
}))

import { generateId } from '@utils/id'
import FormRulesActionList from '../form-rules-action-list.vue'

const defaultProps = {
  modelValue: [],
  actionKeys: [],
  formFields: [],
  qualificationOptions: [],
}

describe('FormRulesActionList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(generateId).mockReturnValue('new-guid')
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, {
      props: defaultProps,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes actions from modelValue prop', () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, {
      props: { ...defaultProps, modelValue: [{ guid: 'a', action: 'setField' }] },
    })
    expect(wrapper.vm.actions).toHaveLength(1)
    expect(wrapper.vm.actions[0].guid).toBe('a')
  })

  it('addNewAction appends new action with generated guid', () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, { props: defaultProps })
    wrapper.vm.addNewAction()
    expect(wrapper.vm.actions).toHaveLength(1)
    expect(wrapper.vm.actions[0].guid).toBe('new-guid')
  })

  it('handleRemoveAction removes action by guid', () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, {
      props: { ...defaultProps, modelValue: [{ guid: 'x' }, { guid: 'y' }] },
    })
    wrapper.vm.handleRemoveAction('x')
    expect(wrapper.vm.actions.map((a) => a.guid)).toEqual(['y'])
  })

  it('handleChange updates action at matching guid', () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, {
      props: { ...defaultProps, modelValue: [{ guid: 'a', action: 'old' }] },
    })
    wrapper.vm.handleChange('a', { action: 'new' })
    expect(wrapper.vm.actions[0].action).toBe('new')
  })

  it('emits update:modelValue when actions change', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, { props: defaultProps })
    wrapper.vm.addNewAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('actionKeysOptions returns all options when no currentAction', () => {
    const actionKeys = [{ key: 'setField' }, { key: 'hideField' }]
    const wrapper = shallowMountWithPlugins(FormRulesActionList, {
      props: { ...defaultProps, actionKeys },
    })
    const result = wrapper.vm.actionKeysOptions(null)
    expect(result).toEqual(actionKeys)
  })

  it('collectActions returns current actions array', () => {
    const wrapper = shallowMountWithPlugins(FormRulesActionList, {
      props: { ...defaultProps, modelValue: [{ guid: 'z' }] },
    })
    expect(wrapper.vm.collectActions()).toHaveLength(1)
  })
})
