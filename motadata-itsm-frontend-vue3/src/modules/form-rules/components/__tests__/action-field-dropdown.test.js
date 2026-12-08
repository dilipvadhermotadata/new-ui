import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('../../helpers/action-field-utils', () => ({
  getActionFields: vi.fn(() => []),
  showHideOptionsUnSupportedSystemFields: [],
}))

vi.mock('@components/dropdown-trigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    template: '<div />',
    props: ['toggle', 'selectedItem', 'placeholder'],
  },
}))

vi.mock('@components/tree-picker/multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    template: '<div />',
    props: ['selectedItems', 'options', 'placeholder', 'allowClear'],
  },
}))

import ActionFieldDropdown from '../action-field-dropdown.vue'
import { getActionFields } from '../../helpers/action-field-utils'

const defaultProps = {
  modelValue: undefined,
  actionKeys: [],
  formFields: [],
  action: 'disable',
  moduleName: 'request',
  multiple: false,
}

describe('ActionFieldDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getActionFields).mockReturnValue([])
  })

  const mountComponent = (props = {}) =>
    shallowMountWithPlugins(ActionFieldDropdown, {
      props: { ...defaultProps, ...props },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // ─── options computed ───────────────────────────────────────────────────────

  describe('options computed', () => {
    it('returns actionKeys unchanged for action not in special list', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      expect(wrapper.vm.options).toEqual(actionKeys)
    })

    it('returns actionKeys unchanged for "show" action (not in special list)', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status' }]
      const wrapper = mountComponent({ action: 'show', actionKeys })
      expect(wrapper.vm.options).toEqual(actionKeys)
    })

    describe('set_value / clear_value filtering', () => {
      it('keeps system field with allowed inputType for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'statusId', isSystemField: true, inputType: 'dropdown' },
        ])
        const actionKeys = [{ key: 'statusId', text: 'Status' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options.map((o) => o.key)).toContain('statusId')
      })

      it('excludes system field with inputType attachment for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'attachmentId', isSystemField: true, inputType: 'attachment' },
        ])
        const actionKeys = [{ key: 'attachmentId', text: 'Attachment' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('excludes system field with inputType description for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'descId', isSystemField: true, inputType: 'description' },
        ])
        const actionKeys = [{ key: 'descId', text: 'Description' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('excludes system field with inputType fileAttachments for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'faId', isSystemField: true, inputType: 'fileAttachments' },
        ])
        const actionKeys = [{ key: 'faId', text: 'File Attachments' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('excludes system field with inputType template for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'tplId', isSystemField: true, inputType: 'template' },
        ])
        const actionKeys = [{ key: 'tplId', text: 'Template' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('excludes system field with inputType transition_model for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'tmId', isSystemField: true, inputType: 'transition_model' },
        ])
        const actionKeys = [{ key: 'tmId', text: 'Transition' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('keeps non-system field with customFieldType !== upload for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '42', isSystemField: false, customFieldType: 'text' },
        ])
        const actionKeys = [{ key: '42', text: 'Custom Text' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('excludes non-system field with customFieldType upload for set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '99', isSystemField: false, customFieldType: 'upload' },
        ])
        const actionKeys = [{ key: '99', text: 'Upload Field' }]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('applies same filtering for clear_value as set_value', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'statusId', isSystemField: true, inputType: 'dropdown' },
          { paramName: 'faId', isSystemField: true, inputType: 'fileAttachments' },
        ])
        const actionKeys = [
          { key: 'statusId', text: 'Status' },
          { key: 'faId', text: 'File Attachments' },
        ]
        const wrapper = mountComponent({ action: 'clear_value', actionKeys })
        expect(wrapper.vm.options.map((o) => o.key)).toEqual(['statusId'])
      })

      it('excludes key not found in getActionFields result', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'statusId', isSystemField: true, inputType: 'dropdown' },
        ])
        const actionKeys = [
          { key: 'statusId', text: 'Status' },
          { key: 'unknownKey', text: 'Unknown' },
        ]
        const wrapper = mountComponent({ action: 'set_value', actionKeys })
        expect(wrapper.vm.options.map((o) => o.key)).toEqual(['statusId'])
      })
    })

    describe('show_options / hide_options filtering', () => {
      it('keeps system field whose inputType is NOT in unsupported list for show_options', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'statusId', isSystemField: true, inputType: 'dropdown' },
        ])
        const actionKeys = [{ key: 'statusId', text: 'Status' }]
        const wrapper = mountComponent({ action: 'show_options', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('keeps custom field with customFieldType dropdown for show_options', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '10', isSystemField: false, customFieldType: 'dropdown', inputType: 'dropdown' },
        ])
        const actionKeys = [{ key: '10', text: 'Dropdown CF' }]
        const wrapper = mountComponent({ action: 'show_options', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('keeps custom field with customFieldType dependent for show_options', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '11', isSystemField: false, customFieldType: 'dependent', inputType: 'dependent' },
        ])
        const actionKeys = [{ key: '11', text: 'Dependent CF' }]
        const wrapper = mountComponent({ action: 'hide_options', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('excludes custom field with customFieldType text for show_options', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '12', isSystemField: false, customFieldType: 'text', inputType: 'text' },
        ])
        const actionKeys = [{ key: '12', text: 'Text CF' }]
        const wrapper = mountComponent({ action: 'show_options', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })
    })

    describe('filter_data filtering', () => {
      it('keeps system field with inputType requester for filter_data', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'requesterId', isSystemField: true, inputType: 'requester' },
        ])
        const actionKeys = [{ key: 'requesterId', text: 'Requester' }]
        const wrapper = mountComponent({ action: 'filter_data', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('keeps system field with inputType technician for filter_data', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'technicianId', isSystemField: true, inputType: 'technician' },
        ])
        const actionKeys = [{ key: 'technicianId', text: 'Technician' }]
        const wrapper = mountComponent({ action: 'filter_data', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('keeps system field with inputType change_reviewer for filter_data', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'reviewerId', isSystemField: true, inputType: 'change_reviewer' },
        ])
        const actionKeys = [{ key: 'reviewerId', text: 'Reviewer' }]
        const wrapper = mountComponent({ action: 'filter_data', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('excludes system field with inputType dropdown for filter_data', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: 'statusId', isSystemField: true, inputType: 'dropdown' },
        ])
        const actionKeys = [{ key: 'statusId', text: 'Status' }]
        const wrapper = mountComponent({ action: 'filter_data', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })

      it('keeps custom dropdown field with inputType requester for filter_data', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '20', isSystemField: false, customFieldType: 'dropdown', inputType: 'requester' },
        ])
        const actionKeys = [{ key: '20', text: 'Custom Requester' }]
        const wrapper = mountComponent({ action: 'filter_data', actionKeys })
        expect(wrapper.vm.options).toHaveLength(1)
      })

      it('excludes custom dropdown field with inputType text for filter_data', () => {
        vi.mocked(getActionFields).mockReturnValue([
          { paramName: '21', isSystemField: false, customFieldType: 'dropdown', inputType: 'text' },
        ])
        const actionKeys = [{ key: '21', text: 'Custom Text Dropdown' }]
        const wrapper = mountComponent({ action: 'filter_data', actionKeys })
        expect(wrapper.vm.options).toHaveLength(0)
      })
    })
  })

  // ─── hasGroupedOptions computed ─────────────────────────────────────────────

  describe('hasGroupedOptions computed', () => {
    it('returns false when no options exist', () => {
      const wrapper = mountComponent({ action: 'disable', actionKeys: [] })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })

    it('returns false when options have no groupName', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status' }]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })

    it('returns false when all groupNames are null', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status', groupName: null },
        { key: 'priorityId', text: 'Priority', groupName: null },
      ]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })

    it('returns false when all groupNames are empty string', () => {
      const actionKeys = [{ key: 'statusId', text: 'Status', groupName: '' }]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(false)
    })

    it('returns true when at least one option has a non-empty groupName', () => {
      const actionKeys = [
        { key: 'statusId', text: 'Status', groupName: 'request_fields' },
        { key: 'priorityId', text: 'Priority' },
      ]
      const wrapper = mountComponent({ action: 'disable', actionKeys })
      expect(wrapper.vm.hasGroupedOptions).toBe(true)
    })
  })

  // ─── normalizedValue computed ───────────────────────────────────────────────

  describe('normalizedValue computed', () => {
    it('wraps single string modelValue in array when multiple=false', () => {
      const wrapper = mountComponent({ modelValue: 'statusId', multiple: false })
      expect(wrapper.vm.normalizedValue).toEqual(['statusId'])
    })

    it('returns empty array when modelValue is undefined and multiple=false', () => {
      const wrapper = mountComponent({ modelValue: undefined, multiple: false })
      expect(wrapper.vm.normalizedValue).toEqual([])
    })

    it('returns array as-is when multiple=true and modelValue is already array', () => {
      const wrapper = mountComponent({ modelValue: ['a', 'b'], multiple: true })
      expect(wrapper.vm.normalizedValue).toEqual(['a', 'b'])
    })

    it('wraps string in array when multiple=true and modelValue is string', () => {
      const wrapper = mountComponent({ modelValue: 'singleVal', multiple: true })
      expect(wrapper.vm.normalizedValue).toEqual(['singleVal'])
    })

    it('returns empty array when modelValue is undefined and multiple=true', () => {
      const wrapper = mountComponent({ modelValue: undefined, multiple: true })
      expect(wrapper.vm.normalizedValue).toEqual([])
    })
  })

  // ─── handleSelectOption ─────────────────────────────────────────────────────

  describe('handleSelectOption', () => {
    it('emits update:modelValue and change with key when multiple=false', () => {
      const wrapper = mountComponent({ multiple: false, modelValue: undefined })
      wrapper.vm.handleSelectOption('statusId')
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0]).toBe('statusId')
      expect(wrapper.emitted('change')[0][0]).toBe('statusId')
    })

    it('appends key when multiple=true and key not present', () => {
      const wrapper = mountComponent({ multiple: true, modelValue: ['a'] })
      wrapper.vm.handleSelectOption('b')
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toEqual(['a', 'b'])
      expect(wrapper.emitted('change')[0][0]).toEqual(['a', 'b'])
    })

    it('removes key when multiple=true and key already present', () => {
      const wrapper = mountComponent({ multiple: true, modelValue: ['a', 'b'] })
      wrapper.vm.handleSelectOption('a')
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toEqual(['b'])
      expect(wrapper.emitted('change')[0][0]).toEqual(['b'])
    })

    it('appends to empty array when multiple=true', () => {
      const wrapper = mountComponent({ multiple: true, modelValue: [] })
      wrapper.vm.handleSelectOption('newKey')
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['newKey'])
    })
  })

  // ─── handleChange ────────────────────────────────────────────────────────────

  describe('handleChange', () => {
    it('emits update:modelValue and change with provided value', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange('someValue')
      expect(wrapper.emitted('update:modelValue')[0][0]).toBe('someValue')
      expect(wrapper.emitted('change')[0][0]).toBe('someValue')
    })

    it('emits with undefined when called with undefined', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange(undefined)
      expect(wrapper.emitted('update:modelValue')[0][0]).toBeUndefined()
    })

    it('emits with array value', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange(['key1', 'key2'])
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['key1', 'key2'])
      expect(wrapper.emitted('change')[0][0]).toEqual(['key1', 'key2'])
    })
  })
})
