import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

vi.mock('@constants', () => ({
  default: { TASK: 'task', ASSET: 'asset' },
}))

vi.mock('@data/form-rules', () => ({
  actionOptions: vi.fn(() => [
    { key: 'set_value', type: 'value', text: 'Set Value' },
    { key: 'disable', type: 'attribute', text: 'Disable' },
    { key: 'hide', type: 'attribute', text: 'Hide' },
    { key: 'run_custom_script', type: 'script', text: 'Run Script' },
    { key: 'filter_data', type: 'filter_data', text: 'Filter Data' },
  ]),
  mandatorySystemFieldParamNames: ['statusId', 'priorityId'],
  ignoreSetValueFiledParamNames: vi.fn((moduleName) => (moduleName === 'task' ? ['dueDate'] : [])),
  hideOnlyFormRuleTabs: ['similarity', 'sla_history', 'activity'],
}))

vi.mock('@modules/form/custom-script-api', () => ({
  searchCustomScriptApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../action-value-dropdown.vue', () => ({
  default: {
    name: 'ActionValueDropdown',
    template: '<div />',
    props: ['modelValue', 'formFields', 'actionKeys', 'actionInputTabKeys', 'action', 'moduleName'],
  },
}))

vi.mock('../action-field-dropdown.vue', () => ({
  default: {
    name: 'ActionFieldDropdown',
    template: '<div />',
    props: ['modelValue', 'actionKeys', 'action', 'formFields', 'multiple', 'moduleName'],
  },
}))

vi.mock('../action-field-value-dropdown.vue', () => ({
  default: {
    name: 'ActionFieldValueDropdown',
    template: '<div />',
    props: [
      'modelValue',
      'formFields',
      'fieldId',
      'defaultData',
      'qualificationOptions',
      'multiple',
      'moduleName',
    ],
  },
}))

vi.mock('../action-filter-data-input.vue', () => ({
  default: {
    name: 'ActionfilterDataInput',
    template: '<div />',
    props: ['modelValue', 'formFields', 'fieldId', 'defaultData', 'moduleName'],
  },
}))

import { searchCustomScriptApi } from '@modules/form/custom-script-api'
import FormRulesActionInput from '../form-rules-action-input.vue'
import {
  actionOptions,
  mandatorySystemFieldParamNames,
  ignoreSetValueFiledParamNames,
} from '@data/form-rules'

const makeProps = (overrides = {}) => ({
  modelValue: { action: 'disable', fieldId: null, fieldValue: null, value: [] },
  ruleData: { formRuleEvent: 'on_field_change', formRuleExecutionOn: 'on_create' },
  moduleName: 'request',
  actionKeys: [{ key: 'statusId', text: 'Status' }],
  tabKeys: [{ key: 'tab1', text: 'Tab 1' }],
  showLabels: false,
  selectedActionList: [],
  formFields: [],
  qualificationOptions: [],
  ...overrides,
})

describe('FormRulesActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(searchCustomScriptApi).mockResolvedValue({ items: [] })
    vi.mocked(actionOptions).mockReturnValue([
      { key: 'set_value', type: 'value', text: 'Set Value' },
      { key: 'disable', type: 'attribute', text: 'Disable' },
      { key: 'hide', type: 'attribute', text: 'Hide' },
      { key: 'run_custom_script', type: 'script', text: 'Run Script' },
      { key: 'filter_data', type: 'filter_data', text: 'Filter Data' },
    ])
    vi.mocked(ignoreSetValueFiledParamNames).mockImplementation((moduleName) =>
      moduleName === 'task' ? ['dueDate'] : []
    )
  })

  const mountComponent = (props = {}) =>
    shallowMountWithPlugins(FormRulesActionInput, {
      props: makeProps(props),
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls fetchAllScriptOptions (searchCustomScriptApi) on mount', () => {
    mountComponent()
    expect(searchCustomScriptApi).toHaveBeenCalledWith({}, 1000, 0)
  })

  // ─── actionOptionsComputed ──────────────────────────────────────────────────

  describe('actionOptionsComputed', () => {
    it('returns all action options when no constraints apply', () => {
      const wrapper = mountComponent({
        moduleName: 'request',
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      expect(wrapper.vm.actionOptionsComputed).toHaveLength(5)
    })

    it('disables options already in selectedActionList with type attribute', () => {
      const wrapper = mountComponent({
        selectedActionList: ['disable'],
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const disableOpt = wrapper.vm.actionOptionsComputed.find((o) => o.key === 'disable')
      expect(disableOpt.disabled).toBe(true)
    })

    it('does not disable options in selectedActionList whose type is not attribute', () => {
      const wrapper = mountComponent({
        selectedActionList: ['set_value'],
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const setValueOpt = wrapper.vm.actionOptionsComputed.find((o) => o.key === 'set_value')
      expect(setValueOpt.disabled).toBe(false)
    })

    it('does not disable options not in selectedActionList', () => {
      const wrapper = mountComponent({
        selectedActionList: ['hide'],
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const disableOpt = wrapper.vm.actionOptionsComputed.find((o) => o.key === 'disable')
      expect(disableOpt.disabled).toBe(false)
    })

    it('filters to only value and script types for on_form_submit event', () => {
      const wrapper = mountComponent({
        ruleData: { formRuleEvent: 'on_form_submit' },
      })
      const options = wrapper.vm.actionOptionsComputed
      expect(options.every((o) => o.type === 'value' || o.type === 'script')).toBe(true)
      expect(options.find((o) => o.key === 'disable')).toBeUndefined()
      expect(options.find((o) => o.key === 'filter_data')).toBeUndefined()
    })

    it('keeps value and script types for on_form_submit but not attribute', () => {
      const wrapper = mountComponent({
        ruleData: { formRuleEvent: 'on_form_submit' },
      })
      const options = wrapper.vm.actionOptionsComputed
      expect(options.find((o) => o.key === 'set_value')).toBeTruthy()
      expect(options.find((o) => o.key === 'run_custom_script')).toBeTruthy()
    })

    it('filters out filter_data type options for task module', () => {
      const wrapper = mountComponent({
        moduleName: 'task',
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const options = wrapper.vm.actionOptionsComputed
      expect(options.find((o) => o.type === 'filter_data')).toBeUndefined()
    })

    it('filters out filter_data type options for asset module', () => {
      const wrapper = mountComponent({
        moduleName: 'asset',
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const options = wrapper.vm.actionOptionsComputed
      expect(options.find((o) => o.type === 'filter_data')).toBeUndefined()
    })

    it('keeps filter_data type options for request module', () => {
      const wrapper = mountComponent({
        moduleName: 'request',
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const options = wrapper.vm.actionOptionsComputed
      expect(options.find((o) => o.type === 'filter_data')).toBeTruthy()
    })

    it('disables multiple attribute options when all are in selectedActionList', () => {
      const wrapper = mountComponent({
        selectedActionList: ['disable', 'hide'],
        ruleData: { formRuleEvent: 'on_field_change' },
      })
      const disableOpt = wrapper.vm.actionOptionsComputed.find((o) => o.key === 'disable')
      const hideOpt = wrapper.vm.actionOptionsComputed.find((o) => o.key === 'hide')
      expect(disableOpt.disabled).toBe(true)
      expect(hideOpt.disabled).toBe(true)
    })
  })

  describe('ActionValueDropdown props', () => {
    it('passes actionKeys unchanged and tab targets only via actionInputTabKeys', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status' }]
      const tabKeys = [{ key: 'tab1', text: 'Tab 1' }]
      const wrapper = mountComponent({
        modelValue: { action: 'disable', fieldId: null, fieldValue: null, value: [] },
        ruleData: { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_update' },
        actionKeys,
        tabKeys,
      })
      const dropdown = wrapper.findComponent({ name: 'ActionValueDropdown' })
      expect(dropdown.props('actionKeys')).toEqual(actionKeys)
      expect(dropdown.props('actionInputTabKeys')).toEqual(tabKeys)
    })
  })

  // ─── actionInputTabKeys ─────────────────────────────────────────────────────

  describe('actionInputTabKeys', () => {
    it('returns empty array when condition is not met', () => {
      const wrapper = mountComponent({
        modelValue: { action: 'disable', fieldId: null, fieldValue: null, value: [] },
        ruleData: { formRuleEvent: 'on_field_change', formRuleExecutionOn: 'on_update' },
      })
      expect(wrapper.vm.actionInputTabKeys).toEqual([])
    })

    it('returns empty array when action is neither disable nor hide', () => {
      const tabKeys = [{ key: 'tab1', text: 'Tab 1' }]
      const wrapper = mountComponent({
        modelValue: { action: 'show', fieldId: null, fieldValue: null, value: [] },
        ruleData: { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_update' },
        tabKeys,
      })
      expect(wrapper.vm.actionInputTabKeys).toEqual([])
    })

    it('returns tabKeys when on_form_load + on_update + hide', () => {
      const tabKeys = [{ key: 'tab1', text: 'Tab 1' }]
      const wrapper = mountComponent({
        modelValue: { action: 'hide', fieldId: null, fieldValue: null, value: [] },
        ruleData: { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_update' },
        tabKeys,
      })
      expect(wrapper.vm.actionInputTabKeys).toEqual(tabKeys)
    })

    it('does not offer tabs for hide on on_create rules', () => {
      const tabKeys = [{ key: 'work', text: 'Work' }]
      const wrapper = mountComponent({
        modelValue: { action: 'hide', fieldId: null, fieldValue: null, value: [] },
        ruleData: { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_create' },
        tabKeys,
      })
      expect(wrapper.vm.actionInputTabKeys).toEqual([])
    })

    it('returns tabKeys when on_form_load + on_update + disable', () => {
      const tabKeys = [{ key: 'tab1', text: 'Tab 1' }]
      const wrapper = mountComponent({
        modelValue: { action: 'disable', fieldId: null, fieldValue: null, value: [] },
        ruleData: { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_update' },
        tabKeys,
      })
      expect(wrapper.vm.actionInputTabKeys).toEqual(tabKeys)
    })

    it.each(['hide', 'disable'])(
      'offers tabs for %s on on_form_load + on_create_and_update rules',
      (action) => {
        const tabKeys = [{ key: 'work_log', text: 'Work Log Tab' }]
        const wrapper = mountComponent({
          modelValue: { action, fieldId: null, fieldValue: null, value: [] },
          ruleData: { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_create_and_update' },
          tabKeys,
        })
        expect(wrapper.vm.actionInputTabKeys).toEqual(tabKeys)
      }
    )
  })

  // ─── supportedActionFields ──────────────────────────────────────────────────

  describe('read-only tabs (similar tickets, SLA, audit trail)', () => {
    const tabKeys = [
      { key: 'work_log', text: 'Work Log Tab' },
      { key: 'similarity', text: 'Similar Tickets Tab' },
      { key: 'sla_history', text: 'SLA Tab' },
      { key: 'activity', text: 'Audit Trail Tab' },
    ]
    const ruleData = { formRuleEvent: 'on_form_load', formRuleExecutionOn: 'on_update' }

    it('are not offered for Disable', () => {
      const wrapper = mountComponent({ modelValue: { action: 'disable' }, ruleData, tabKeys })
      expect(wrapper.vm.actionInputTabKeys.map((t) => t.key)).toEqual(['work_log'])
    })

    it('are offered for Hide', () => {
      const wrapper = mountComponent({ modelValue: { action: 'hide' }, ruleData, tabKeys })
      expect(wrapper.vm.actionInputTabKeys).toEqual(tabKeys)
    })
  })

  describe('supportedActionFields', () => {
    it('returns actionKeys as-is for action other than clear_value or set_value', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const wrapper = mountComponent({
        modelValue: { action: 'disable', fieldId: null, fieldValue: null, value: [] },
        actionKeys,
      })
      expect(wrapper.vm.supportedActionFields).toEqual(actionKeys)
    })

    it('filters out mandatorySystemFieldParamNames for clear_value', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'priorityId', text: 'Priority' },
        { key: 'categoryId', text: 'Category' },
      ]
      // mandatorySystemFieldParamNames = ['statusId', 'priorityId'] from mock
      const wrapper = mountComponent({
        modelValue: { action: 'clear_value', fieldId: null, fieldValue: null, value: [] },
        actionKeys,
      })
      const result = wrapper.vm.supportedActionFields
      expect(result.map((f) => f.key)).toEqual(['categoryId'])
    })

    it('keeps all actionKeys for clear_value when none are in mandatory list', () => {
      const actionKeys = [{ key: 'categoryId', text: 'Category' }]
      const wrapper = mountComponent({
        modelValue: { action: 'clear_value', fieldId: null, fieldValue: null, value: [] },
        actionKeys,
      })
      expect(wrapper.vm.supportedActionFields).toEqual(actionKeys)
    })

    it('filters out ignoreSetValueFiledParamNames for set_value on task module', () => {
      // ignoreSetValueFiledParamNames('task') returns ['dueDate'] from mock
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'dueDate', text: 'Due Date' },
      ]
      const wrapper = mountComponent({
        moduleName: 'task',
        modelValue: { action: 'set_value', fieldId: null, fieldValue: null, value: [] },
        actionKeys,
      })
      const result = wrapper.vm.supportedActionFields
      expect(result.map((f) => f.key)).toEqual(['statusId'])
    })

    it('returns actionKeys as-is for set_value on request module (no ignores)', () => {
      // ignoreSetValueFiledParamNames('request') returns [] from mock
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'dueDate', text: 'Due Date' },
      ]
      const wrapper = mountComponent({
        moduleName: 'request',
        modelValue: { action: 'set_value', fieldId: null, fieldValue: null, value: [] },
        actionKeys,
      })
      expect(wrapper.vm.supportedActionFields).toEqual(actionKeys)
    })
  })

  // ─── handleActionChange ─────────────────────────────────────────────────────

  describe('handleActionChange', () => {
    it('resets fieldId, fieldValue, setFieldActionType and value', async () => {
      const wrapper = mountComponent({
        modelValue: {
          action: 'set_value',
          fieldId: 'statusId',
          fieldValue: 'open',
          setFieldActionType: 'to',
          value: ['x'],
        },
      })
      wrapper.vm.handleActionChange()
      await nextTick()
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      const lastEmit = emitted.at(-1)[0]
      expect(lastEmit.fieldId).toBeNull()
      expect(lastEmit.fieldValue).toBeNull()
      expect(lastEmit.setFieldActionType).toBeUndefined()
      expect(lastEmit.value).toEqual([])
    })

    it('preserves the current action after reset', async () => {
      const wrapper = mountComponent({
        modelValue: { action: 'set_value', fieldId: 'statusId', fieldValue: 'open', value: [] },
      })
      wrapper.vm.handleActionChange()
      await nextTick()
      const lastEmit = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(lastEmit.action).toBe('set_value')
    })
  })

  // ─── handleFieldDropdownChange ──────────────────────────────────────────────

  describe('handleFieldDropdownChange', () => {
    it('clears fieldValue when field is changed (regression: Issue 4 — stale value carried over to new field)', async () => {
      const wrapper = mountComponent({
        modelValue: {
          action: 'set_value',
          fieldId: 'urgencyId', // simulate fieldId already changed by v-model
          fieldValue: 'medium', // stale value from previous field (priorityId)
          setFieldActionType: 'to',
          value: [],
        },
      })
      wrapper.vm.handleFieldDropdownChange()
      await nextTick()
      const lastEmit = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(lastEmit.fieldValue).toBeNull()
    })

    it('sets setFieldActionType to "to" when action is set_value', async () => {
      const wrapper = mountComponent({
        modelValue: {
          action: 'set_value',
          fieldId: 'urgencyId',
          fieldValue: 'medium',
          setFieldActionType: undefined,
          value: [],
        },
      })
      wrapper.vm.handleFieldDropdownChange()
      await nextTick()
      const lastEmit = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(lastEmit.setFieldActionType).toBe('to')
    })

    it('does not add setFieldActionType for non-set_value actions', async () => {
      const wrapper = mountComponent({
        modelValue: {
          action: 'clear_value',
          fieldId: 'urgencyId',
          fieldValue: 'medium',
          value: [],
        },
      })
      wrapper.vm.handleFieldDropdownChange()
      await nextTick()
      const lastEmit = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(lastEmit.setFieldActionType).toBeUndefined()
    })

    it('preserves action and fieldId after clearing value', async () => {
      const wrapper = mountComponent({
        modelValue: {
          action: 'set_value',
          fieldId: 'urgencyId',
          fieldValue: 'medium',
          value: [],
        },
      })
      wrapper.vm.handleFieldDropdownChange()
      await nextTick()
      const lastEmit = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(lastEmit.action).toBe('set_value')
      expect(lastEmit.fieldId).toBe('urgencyId')
    })
  })

  // ─── formData deep watch → emits update:modelValue ─────────────────────────

  describe('formData deep watch', () => {
    it('emits update:modelValue when formData changes', async () => {
      const wrapper = mountComponent({
        modelValue: { action: 'disable', fieldId: null, fieldValue: null, value: [] },
      })
      // Directly update internal formData by calling handleActionChange
      wrapper.vm.handleActionChange()
      await nextTick()
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    })
  })

  // ─── fetchAllScriptOptions ──────────────────────────────────────────────────

  describe('fetchAllScriptOptions', () => {
    it('populates scriptOptions from API response', async () => {
      vi.mocked(searchCustomScriptApi).mockResolvedValue({
        items: [
          { id: 1, name: 'Script One' },
          { id: 2, name: 'Script Two' },
        ],
      })
      const wrapper = mountComponent()
      await nextTick()
      // Allow the promise to resolve
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.scriptOptions).toHaveLength(2)
      expect(wrapper.vm.scriptOptions[0]).toEqual({ text: 'Script One', key: 1 })
      expect(wrapper.vm.scriptOptions[1]).toEqual({ text: 'Script Two', key: 2 })
    })

    it('handles API failure gracefully (no throw)', async () => {
      vi.mocked(searchCustomScriptApi).mockRejectedValue(new Error('API Error'))
      const wrapper = mountComponent()
      await nextTick()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.scriptOptions).toEqual([])
    })
  })
})
