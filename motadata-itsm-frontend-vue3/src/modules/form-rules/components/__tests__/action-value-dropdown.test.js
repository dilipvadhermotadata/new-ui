import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('../../helpers/action-field-utils', () => ({
  getActionFields: vi.fn(() => []),
}))

vi.mock('@components/tree-picker/multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    template: '<div />',
    props: [
      'selectedItems',
      'options',
      'placeholder',
      'allowClear',
      'disabled',
      'asTag',
      'asInput',
    ],
  },
}))

vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, term, key) =>
    list.filter((item) =>
      String(item[key] || '')
        .toLowerCase()
        .includes(term.toLowerCase())
    )
  ),
}))

import ActionValueDropdown from '../action-value-dropdown.vue'
import { getActionFields } from '../../helpers/action-field-utils'

const defaultProps = {
  modelValue: [],
  actionKeys: [],
  actionInputTabKeys: [],
  formFields: [],
  moduleName: 'request',
  action: 'disable',
}

describe('ActionValueDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getActionFields).mockReturnValue([])
  })

  const mountComponent = (props = {}) =>
    shallowMountWithPlugins(ActionValueDropdown, {
      props: { ...defaultProps, ...props },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  describe('options computed', () => {
    it('returns all actionKeys + actionInputTabKeys for hide action (no filtering)', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const actionInputTabKeys = [{ key: 'tab1', text: 'Tab 1' }]
      const wrapper = mountComponent({ action: 'hide', actionKeys, actionInputTabKeys })
      expect(wrapper.vm.options).toEqual([...actionKeys, ...actionInputTabKeys])
    })

    it('returns all actionKeys + actionInputTabKeys for show action (no filtering)', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status' }]
      const actionInputTabKeys = [{ key: 'tabA', text: 'Tab A' }]
      const wrapper = mountComponent({ action: 'show', actionKeys, actionInputTabKeys })
      expect(wrapper.vm.options).toEqual([...actionKeys, ...actionInputTabKeys])
    })

    it('filters actionKeys to only fields present in getActionFields result for disable action', () => {
      vi.mocked(getActionFields).mockReturnValue([
        { paramName: 'statusId', name: 'Status', inputType: 'dropdown' },
      ])
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      const optionKeys = wrapper.vm.options.map((o) => o.key)
      expect(optionKeys).toContain('statusId')
      expect(optionKeys).not.toContain('priorityId')
    })

    it('always includes linkAssetIds even if not in getActionFields result', () => {
      vi.mocked(getActionFields).mockReturnValue([])
      const actionKeys = [{ key: 'linkAssetIds', text: 'Link Assets' }]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      const optionKeys = wrapper.vm.options.map((o) => o.key)
      expect(optionKeys).toContain('linkAssetIds')
    })

    it('always includes linkCiIds even if not in getActionFields result', () => {
      vi.mocked(getActionFields).mockReturnValue([])
      const actionKeys = [{ key: 'linkCiIds', text: 'Link CIs' }]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      const optionKeys = wrapper.vm.options.map((o) => o.key)
      expect(optionKeys).toContain('linkCiIds')
    })

    it('includes actionInputTabKeys even for non-hide/show actions', () => {
      vi.mocked(getActionFields).mockReturnValue([])
      const actionInputTabKeys = [{ key: 'tabKey1', text: 'Tab 1' }]
      const wrapper = mountComponent({ action: 'disable', actionInputTabKeys })
      const optionKeys = wrapper.vm.options.map((o) => o.key)
      expect(optionKeys).toContain('tabKey1')
    })
  })

  describe('hasGroupedOptions computed', () => {
    it('returns false when no option has a groupName', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status' }]
      const wrapper = mountComponent({ action: 'hide', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })

    it('returns true when at least one option has a non-null groupName', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status', groupName: 'request_fields' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const wrapper = mountComponent({ action: 'hide', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(true)
    })

    it('returns false when all options have null groupName', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status', groupName: null },
        { key: 'priorityId', text: 'Priority', groupName: null },
      ]
      const wrapper = mountComponent({ action: 'hide', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })

    it('returns false when all options have empty string groupName', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status', groupName: '' }]
      const wrapper = mountComponent({ action: 'hide', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })
  })

  describe('handleSelectOption', () => {
    it('appends key to modelValue when key is not already present', () => {
      // Provide actionKeys that cover the modelValue so the created-block does not emit
      const actionKeys = [{ key: 'statusId', text: 'Status' }]
      const wrapper = mountComponent({ modelValue: ['statusId'], action: 'hide', actionKeys })
      wrapper.vm.handleSelectOption('priorityId')
      expect(wrapper.emitted('change')).toBeTruthy()
      const emissions = wrapper.emitted('change')
      const lastEmit = emissions[emissions.length - 1][0]
      expect(lastEmit).toEqual(['statusId', 'priorityId'])
      const mvEmissions = wrapper.emitted('update:modelValue')
      expect(mvEmissions[mvEmissions.length - 1][0]).toEqual(['statusId', 'priorityId'])
    })

    it('removes key from modelValue when key is already present', () => {
      // Provide actionKeys that cover all modelValue keys so created-block does not emit
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const wrapper = mountComponent({
        modelValue: ['statusId', 'priorityId'],
        action: 'hide',
        actionKeys,
      })
      wrapper.vm.handleSelectOption('statusId')
      const emissions = wrapper.emitted('change')
      const lastEmit = emissions[emissions.length - 1][0]
      expect(lastEmit).toEqual(['priorityId'])
      const mvEmissions = wrapper.emitted('update:modelValue')
      expect(mvEmissions[mvEmissions.length - 1][0]).toEqual(['priorityId'])
    })

    it('appends to empty modelValue', () => {
      const wrapper = mountComponent({ modelValue: [], action: 'hide' })
      wrapper.vm.handleSelectOption('newKey')
      expect(wrapper.emitted('change')[0][0]).toEqual(['newKey'])
    })

    it('emits both change and update:modelValue events', () => {
      const wrapper = mountComponent({ modelValue: [], action: 'hide' })
      wrapper.vm.handleSelectOption('someKey')
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    })
  })

  describe('handleChange', () => {
    it('emits change and update:modelValue with provided value', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange(['key1', 'key2'])
      expect(wrapper.emitted('change')[0][0]).toEqual(['key1', 'key2'])
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['key1', 'key2'])
    })

    it('emits with empty array', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange([])
      expect(wrapper.emitted('change')[0][0]).toEqual([])
    })
  })

  describe('created logic — removes stale modelValue keys', () => {
    it('emits change and update:modelValue with stale key removed on mount', () => {
      const actionKeys = [{ key: 'validKey', text: 'Valid' }]
      const wrapper = mountComponent({
        modelValue: ['validKey', 'staleKey'],
        actionKeys,
        action: 'hide',
      })
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0][0]).toEqual(['validKey'])
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['validKey'])
    })

    it('does not emit when all modelValue keys are present in actionKeys', () => {
      const actionKeys = [
        { key: 'key1', text: 'Key 1' },
        { key: 'key2', text: 'Key 2' },
      ]
      const wrapper = mountComponent({
        modelValue: ['key1', 'key2'],
        actionKeys,
        action: 'hide',
      })
      expect(wrapper.emitted('change')).toBeFalsy()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('keeps saved tab values that come only through actionInputTabKeys', () => {
      const wrapper = mountComponent({
        modelValue: ['statusId', 'work_log'],
        actionKeys: [{ key: 'statusId', text: 'Status' }],
        actionInputTabKeys: [{ key: 'work_log', text: 'Work Log Tab' }],
        action: 'hide',
      })
      expect(wrapper.emitted('change')).toBeFalsy()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('does not emit when modelValue is empty', () => {
      const wrapper = mountComponent({ modelValue: [], actionKeys: [], action: 'hide' })
      expect(wrapper.emitted('change')).toBeFalsy()
    })

    it('removes multiple stale keys', () => {
      const actionKeys = [{ key: 'goodKey', text: 'Good' }]
      const wrapper = mountComponent({
        modelValue: ['goodKey', 'stale1', 'stale2'],
        actionKeys,
        action: 'hide',
      })
      expect(wrapper.emitted('change')[0][0]).toEqual(['goodKey'])
    })
  })
})
