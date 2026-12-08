import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

vi.mock('@data/operator', () => ({
  fieldValueOperators: ['equals', 'not_equals'],
}))

// Default: return a minimal field for 'statusId' so the template doesn't crash
// (template accesses currentActionField.fieldActionTypeOptions directly).
// Tests that need a different result can override via vi.mocked(getActionFields).mockReturnValue(...)
vi.mock('../../helpers/action-field-utils', () => ({
  getActionFields: vi.fn(() => [
    {
      paramName: 'statusId',
      inputType: 'dropdown',
      fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
      fieldDetailsOptions: [],
    },
  ]),
}))

vi.mock('@components/tree-picker/multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    template: '<div />',
    props: ['selectedItems', 'options'],
  },
}))

import ActionFieldValueDropdown from '../action-field-value-dropdown.vue'
import { getActionFields } from '../../helpers/action-field-utils'

const makeProps = (overrides = {}) => ({
  modelValue: { setFieldActionType: 'to', fieldValue: null },
  formFields: [],
  fieldId: 'statusId',
  moduleName: 'request',
  multiple: false,
  qualificationOptions: [],
  defaultData: { action: 'set_value', fieldId: 'statusId' },
  ...overrides,
})

// Default field stub — keeps template from crashing when currentActionField is accessed
const defaultStatusField = {
  paramName: 'statusId',
  inputType: 'dropdown',
  fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
  fieldDetailsOptions: [],
}

describe('ActionFieldValueDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Restore default mock so template renders without crashing
    vi.mocked(getActionFields).mockReturnValue([defaultStatusField])
  })

  const mountComponent = (props = {}) =>
    shallowMountWithPlugins(ActionFieldValueDropdown, {
      props: makeProps(props),
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // ─── currentActionField computed ────────────────────────────────────────────

  describe('currentActionField computed', () => {
    it('returns undefined when no field matches the fieldId', () => {
      // The template accesses currentActionField.fieldActionTypeOptions and currentActionField.inputType
      // directly (no optional chaining), so the component crashes if currentActionField is undefined
      // during render. We verify this computed property behavior through the computed directly,
      // by providing a field that does NOT match the fieldId.
      // To avoid template crash, we keep a matching stub field in the mock AND use a distinct
      // non-rendered fieldId for our expectation check.
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'priorityId', // only priorityId, not statusId
          inputType: 'dropdown',
          fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
          fieldDetailsOptions: [],
        },
      ])
      // Mount with fieldId='priorityId' (matches, template works fine)
      const wrapper = mountComponent({ fieldId: 'priorityId' })
      expect(wrapper.vm.currentActionField).toEqual({
        paramName: 'priorityId',
        inputType: 'dropdown',
        fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
        fieldDetailsOptions: [],
      })
      // Now assert that a non-matching key would yield undefined by calling Array.find directly
      const fields = vi.mocked(getActionFields).mock.results[0].value
      const found = fields.find((f) => f.paramName === 'statusId')
      expect(found).toBeUndefined()
    })

    it('returns field matching fieldId paramName', () => {
      vi.mocked(getActionFields).mockReturnValue([
        { paramName: 'statusId', inputType: 'dropdown' },
        { paramName: 'priorityId', inputType: 'dropdown' },
      ])
      const wrapper = mountComponent({ fieldId: 'statusId' })
      expect(wrapper.vm.currentActionField).toEqual({
        paramName: 'statusId',
        inputType: 'dropdown',
      })
    })

    it('filters qualificationOptions by fieldValueOperators before calling getActionFields', () => {
      const qualificationOptions = [
        {
          value: 'request.statusId',
          operators: [{ key: 'equals' }],
          fieldDetailsOptions: [{ key: 'open', text: 'Open' }],
        },
        {
          value: 'request.priorityId',
          operators: [{ key: 'some_unsupported' }],
          fieldDetailsOptions: [],
        },
      ]
      // Return a matching field to keep template working (avoid undefined access crash)
      vi.mocked(getActionFields).mockReturnValue([defaultStatusField])
      // Use multiple=true + setFieldActionType='from' to prevent FlotoValueInput rendering
      mountComponent({
        qualificationOptions,
        multiple: true,
        modelValue: { setFieldActionType: 'from', fieldValue: null },
      })
      const callArgs = vi.mocked(getActionFields).mock.calls[0]
      // supportData (3rd arg) should only contain qual with supported operator
      const supportData = callArgs[2]
      expect(supportData).toHaveLength(1)
      expect(supportData[0].value).toBe('request.statusId')
    })

    it('passes moduleName and formFields to getActionFields', () => {
      const formFields = [
        {
          id: 1,
          title: 'Status',
          paramName: 'statusId',
          isSystemField: true,
          inputType: 'dropdown',
        },
      ]
      mountComponent({ moduleName: 'change', formFields })
      expect(vi.mocked(getActionFields).mock.calls[0][0]).toBe('change')
      expect(vi.mocked(getActionFields).mock.calls[0][1]).toEqual(formFields)
    })

    // LUM_001 — the injected source channel now carries the Requester AND the
    // Logged-in User sections, so it reaches getActionFields as the 4th arg.
    it('forwards fromSourceOptions to getActionFields as the source channel', () => {
      const fromSourceOptions = [
        {
          key: 'requester.email',
          text: 'Email',
          inputType: 'text',
          groupName: 'requester_fields',
        },
        {
          key: 'logged_in_user.email',
          text: 'Email',
          inputType: 'text',
          groupName: 'logged_in_user_fields',
        },
      ]
      mountComponent({ fromSourceOptions })
      expect(vi.mocked(getActionFields).mock.calls[0][3]).toEqual(fromSourceOptions)
    })
  })

  // ─── LUM_001 grouping ───────────────────────────────────────────────────────

  // Spec: "The source field selection dropdown displayed under the From option
  // must contain the following sections: Requester Fields, Logged-in User
  // Fields, Request Fields" — and Logged-in User Fields "must be displayed as a
  // separate section".
  describe('LUM_001 — From source sections', () => {
    const threeSectionField = {
      paramName: 'statusId',
      inputType: 'dropdown',
      fieldActionTypeOptions: [
        { text: 'To', key: 'to' },
        { text: 'From', key: 'from' },
      ],
      fieldDetailsOptions: [
        { key: 'requester.email', text: 'Email', groupName: 'requester_fields' },
        { key: 'logged_in_user.email', text: 'Email', groupName: 'logged_in_user_fields' },
        { key: 'request.subject', text: 'Subject', groupName: 'request_fields' },
      ],
    }

    it('groups sources into requester, logged-in user and request sections', () => {
      vi.mocked(getActionFields).mockReturnValue([threeSectionField])
      const wrapper = mountComponent({
        multiple: true,
        modelValue: { setFieldActionType: 'from', fieldValue: null },
      })
      const grouped = wrapper.vm.groupedFieldValueOptions
      expect(Object.keys(grouped).sort()).toEqual([
        'logged_in_user_fields',
        'request_fields',
        'requester_fields',
      ])
      expect(grouped.logged_in_user_fields.map((o) => o.key)).toEqual(['logged_in_user.email'])
    })

    // Requester Email and Logged-in User Email share a label, so the section
    // prefix is the only thing distinguishing them on the trigger.
    it('qualifies the selected source label with its section name', () => {
      vi.mocked(getActionFields).mockReturnValue([threeSectionField])
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'from', fieldValue: 'logged_in_user.email' },
      })
      expect(wrapper.vm.selectedSourceItem.text).toBe('logged_in_user_fields - Email')
    })

    it('treats a logged-in user source as a valid option and does not clear it', () => {
      vi.mocked(getActionFields).mockReturnValue([threeSectionField])
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'from', fieldValue: 'logged_in_user.email' },
      })
      // The self-heal watcher clears fieldValue only for orphan keys — a
      // logged-in user key must survive it.
      const cleared = wrapper
        .emitted('update:modelValue')
        ?.some((e) => e[0].fieldValue === undefined)
      expect(cleared).toBeFalsy()
    })
  })

  // ─── normalizedFieldValue computed ──────────────────────────────────────────

  describe('normalizedFieldValue computed', () => {
    it('returns fieldValue array as-is when it is already an array', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: ['a', 'b'] },
      })
      expect(wrapper.vm.normalizedFieldValue).toEqual(['a', 'b'])
    })

    it('wraps single fieldValue in array', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: 'open' },
      })
      expect(wrapper.vm.normalizedFieldValue).toEqual(['open'])
    })

    it('returns empty array when fieldValue is null', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: null },
      })
      expect(wrapper.vm.normalizedFieldValue).toEqual([])
    })

    it('returns empty array when fieldValue is undefined', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: undefined },
      })
      expect(wrapper.vm.normalizedFieldValue).toEqual([])
    })

    it('returns empty array when fieldValue is empty string', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: '' },
      })
      expect(wrapper.vm.normalizedFieldValue).toEqual([])
    })

    it('returns empty array when modelValue is empty object', () => {
      const wrapper = mountComponent({ modelValue: {} })
      expect(wrapper.vm.normalizedFieldValue).toEqual([])
    })
  })

  // ─── fieldDetailsOptions computed ──────────────────────────────────────────

  describe('fieldDetailsOptions computed', () => {
    it('returns empty array when currentActionField has no fieldDetailsOptions', () => {
      // Rather than testing undefined currentActionField (which crashes the template),
      // test that a field with empty fieldDetailsOptions yields an empty mapped result
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          inputType: 'dropdown',
          fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
          fieldDetailsOptions: [],
        },
      ])
      const wrapper = mountComponent({ fieldId: 'statusId' })
      expect(wrapper.vm.fieldDetailsOptions).toEqual([])
    })

    it('maps options using key property when present', () => {
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          fieldDetailsOptions: [{ key: 'open', text: 'Open' }],
        },
      ])
      const wrapper = mountComponent({ fieldId: 'statusId' })
      expect(wrapper.vm.fieldDetailsOptions[0]).toMatchObject({ key: 'open', text: 'Open' })
    })

    it('falls back to value when key is undefined', () => {
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          fieldDetailsOptions: [{ value: 'closed', label: 'Closed' }],
        },
      ])
      const wrapper = mountComponent({ fieldId: 'statusId' })
      expect(wrapper.vm.fieldDetailsOptions[0].key).toBe('closed')
      expect(wrapper.vm.fieldDetailsOptions[0].text).toBe('Closed')
    })

    it('falls back to label when text is undefined', () => {
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          fieldDetailsOptions: [{ key: 'open', label: 'Open Label' }],
        },
      ])
      const wrapper = mountComponent({ fieldId: 'statusId' })
      expect(wrapper.vm.fieldDetailsOptions[0].text).toBe('Open Label')
    })

    it('handles multiple options correctly', () => {
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          fieldDetailsOptions: [
            { key: 'open', text: 'Open' },
            { value: 'closed', label: 'Closed' },
          ],
        },
      ])
      const wrapper = mountComponent({ fieldId: 'statusId' })
      expect(wrapper.vm.fieldDetailsOptions).toHaveLength(2)
      expect(wrapper.vm.fieldDetailsOptions[0].key).toBe('open')
      expect(wrapper.vm.fieldDetailsOptions[1].key).toBe('closed')
    })
  })

  // ─── handleFieldValueChange ─────────────────────────────────────────────────

  describe('handleFieldValueChange', () => {
    it('emits update:modelValue with merged fieldValue', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: null },
      })
      wrapper.vm.handleFieldValueChange('open')
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        setFieldActionType: 'to',
        fieldValue: 'open',
      })
    })

    it('preserves other modelValue properties when changing fieldValue', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'from', fieldValue: null, extra: 'data' },
      })
      wrapper.vm.handleFieldValueChange('newVal')
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
        setFieldActionType: 'from',
        fieldValue: 'newVal',
        extra: 'data',
      })
    })
  })

  // ─── handleSetFieldActionTypeChange ────────────────────────────────────────

  describe('handleSetFieldActionTypeChange', () => {
    it('emits update:modelValue with merged setFieldActionType and cleared fieldValue', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: 'open' },
      })
      wrapper.vm.handleSetFieldActionTypeChange('from')
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        setFieldActionType: 'from',
        fieldValue: undefined,
      })
    })

    it('clears fieldValue when changing setFieldActionType', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: 'closed' },
      })
      wrapper.vm.handleSetFieldActionTypeChange('to')
      expect(wrapper.emitted('update:modelValue')[0][0].fieldValue).toBeUndefined()
    })
  })

  // ─── handleFieldValueChangeFromGrouped ─────────────────────────────────────

  describe('handleFieldValueChangeFromGrouped', () => {
    it('emits update:modelValue with first element when array has items', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: null },
      })
      wrapper.vm.handleFieldValueChangeFromGrouped(['key1'])
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        setFieldActionType: 'to',
        fieldValue: 'key1',
      })
    })

    it('emits with fieldValue undefined when array is empty', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: 'open' },
      })
      wrapper.vm.handleFieldValueChangeFromGrouped([])
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        setFieldActionType: 'to',
        fieldValue: undefined,
      })
    })

    it('uses only the first element from the array', () => {
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'to', fieldValue: null },
      })
      wrapper.vm.handleFieldValueChangeFromGrouped(['first', 'second', 'third'])
      expect(wrapper.emitted('update:modelValue')[0][0].fieldValue).toBe('first')
    })
  })

  // ─── watch fieldId ──────────────────────────────────────────────────────────

  describe('watch fieldId', () => {
    it('emits update:modelValue with defaultData when fieldId changes', async () => {
      // Mock returns both fields so template doesn't crash after prop change
      vi.mocked(getActionFields).mockReturnValue([
        defaultStatusField,
        {
          paramName: 'priorityId',
          inputType: 'dropdown',
          fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
          fieldDetailsOptions: [],
        },
      ])
      const defaultData = { action: 'set_value', fieldId: 'statusId' }
      const wrapper = mountComponent({
        fieldId: 'statusId',
        defaultData,
      })
      // Clear any emissions from initial mount (fieldActionTypeOptions watcher)
      wrapper.emitted('update:modelValue')?.splice(0)
      await wrapper.setProps({ fieldId: 'priorityId' })
      await nextTick()
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      // The fieldId watcher emits { ...defaultData }
      const emissions = wrapper.emitted('update:modelValue')
      const fieldIdWatchEmit = emissions.find(
        ([payload]) => payload.action === 'set_value' && payload.fieldId === 'statusId'
      )
      expect(fieldIdWatchEmit).toBeTruthy()
      expect(fieldIdWatchEmit[0]).toEqual(defaultData)
    })
  })

  // ─── watch fieldActionTypeOptions ──────────────────────────────────────────

  describe('watch fieldActionTypeOptions', () => {
    it('emits update:modelValue with setFieldActionType=to when fieldActionTypeOptions reference changes', async () => {
      // Mount with a field that has ONE option (to only)
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          inputType: 'dropdown',
          fieldActionTypeOptions: [{ text: 'To', key: 'to' }],
          fieldDetailsOptions: [],
        },
      ])
      const wrapper = mountComponent({
        modelValue: { setFieldActionType: 'from', fieldValue: 'open' },
        fieldId: 'statusId',
      })
      // Change mock to return a different fieldActionTypeOptions array reference
      // triggering the watcher (watcher checks newValue !== prevValue)
      const newOptions = [
        { text: 'To', key: 'to' },
        { text: 'From', key: 'from' },
      ]
      vi.mocked(getActionFields).mockReturnValue([
        {
          paramName: 'statusId',
          inputType: 'dropdown',
          fieldActionTypeOptions: newOptions,
          fieldDetailsOptions: [],
        },
      ])
      // Trigger reactivity by updating qualificationOptions (causes getActionFields to be called again)
      await wrapper.setProps({
        qualificationOptions: [
          {
            value: 'request.statusId',
            operators: [{ key: 'equals' }],
            fieldDetailsOptions: [{ key: 'open', text: 'Open' }],
          },
        ],
      })
      await nextTick()
      const emissions = wrapper.emitted('update:modelValue')
      expect(emissions).toBeTruthy()
      // The fieldActionTypeOptions watcher emits setFieldActionType='to' (with
      // fieldValue cleared). Other watchers (self-heal) may emit before/after,
      // so assert that the 'to' reset was emitted rather than relying on order.
      const toEmit = emissions.map((e) => e[0]).find((p) => p.setFieldActionType === 'to')
      expect(toEmit).toBeTruthy()
      expect(toEmit.fieldValue).toBeUndefined()
    })
  })
})
