import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    userFields: vi.fn(() => []),
  })),
}))

vi.mock('../../helpers/action-field-utils', () => ({
  getActionFields: vi.fn((moduleName, fields) =>
    fields.map((f) => ({ ...f, paramName: f.paramName || String(f.id), name: f.name || f.title }))
  ),
}))

import ActionFilterDataInput from '../action-filter-data-input.vue'
import { useFormComputed } from '@/state/form/helpers'
import { getActionFields } from '../../helpers/action-field-utils'

const defaultProps = {
  modelValue: {},
  formFields: [],
  fieldId: 'someField',
  moduleName: 'request',
  defaultData: {},
}

describe('ActionFilterDataInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useFormComputed).mockReturnValue({
      userFields: vi.fn(() => []),
    })
    vi.mocked(getActionFields).mockImplementation((moduleName, fields) =>
      fields.map((f) => ({ ...f, paramName: f.paramName || String(f.id), name: f.name || f.title }))
    )
  })

  const mountComponent = (props = {}) =>
    shallowMountWithPlugins(ActionFilterDataInput, {
      props: { ...defaultProps, ...props },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  describe('userFieldOptions computed', () => {
    it('always includes locationId as first item', () => {
      const wrapper = mountComponent()
      const options = wrapper.vm.userFieldOptions
      expect(options[0].key).toBe('locationId')
      expect(options[0].inputType).toBe('location')
    })

    it('always includes departmentId as second item', () => {
      const wrapper = mountComponent()
      const options = wrapper.vm.userFieldOptions
      expect(options[1].key).toBe('departmentId')
      expect(options[1].inputType).toBe('department')
    })

    it('includes user custom fields after the two fixed items', () => {
      vi.mocked(useFormComputed).mockReturnValue({
        userFields: vi.fn(() => [{ id: 1, title: 'My Field', inputType: 'text' }]),
      })
      const wrapper = mountComponent()
      const options = wrapper.vm.userFieldOptions
      expect(options).toHaveLength(3)
      expect(options[2].key).toBe('1')
      expect(options[2].inputType).toBe('text')
    })

    it('has exactly 2 items when userFields returns empty', () => {
      const wrapper = mountComponent()
      const options = wrapper.vm.userFieldOptions
      expect(options).toHaveLength(2)
    })
  })

  describe('requestCustomFieldsOptions computed', () => {
    it('returns empty array when formFields is empty', () => {
      const wrapper = mountComponent({ formFields: [] })
      expect(wrapper.vm.requestCustomFieldsOptions).toEqual([])
    })

    it('maps fields through getActionFields and returns text/key/inputType', () => {
      const fields = [
        { id: 10, title: 'Category', paramName: 'categoryId', inputType: 'dropdown', isSystemField: true },
      ]
      vi.mocked(getActionFields).mockReturnValue([
        { id: 10, name: 'Category', paramName: 'categoryId', inputType: 'dropdown' },
      ])
      const wrapper = mountComponent({ formFields: fields })
      const opts = wrapper.vm.requestCustomFieldsOptions
      expect(opts).toHaveLength(1)
      expect(opts[0]).toEqual({ text: 'Category', key: 'categoryId', inputType: 'dropdown' })
    })

    it('excludes fields with inputType system from being passed', () => {
      const fields = [
        { id: 1, title: 'Section', paramName: 'sec', inputType: 'section' },
        { id: 2, title: 'Label', paramName: 'lbl', inputType: 'label' },
        { id: 3, title: 'Upload', paramName: 'upl', inputType: 'upload' },
        { id: 4, title: 'Dependent', paramName: 'dep', inputType: 'dependent' },
        { id: 5, title: 'System', paramName: 'sys', inputType: 'system' },
        { id: 6, title: 'Valid', paramName: 'val', inputType: 'text' },
      ]
      vi.mocked(getActionFields).mockImplementation((moduleName, filteredFields) => {
        return filteredFields.map((f) => ({ ...f, name: f.title }))
      })
      const wrapper = mountComponent({ formFields: fields })
      // getActionFields should only receive the 'Valid' field
      const callArgs = vi.mocked(getActionFields).mock.calls[0][1]
      expect(callArgs).toHaveLength(1)
      expect(callArgs[0].paramName).toBe('val')
    })
  })

  describe('filteredRequestFieldOptions computed', () => {
    it('returns all requestFieldOptions when modelValue.userField is empty', () => {
      vi.mocked(getActionFields).mockReturnValue([
        { name: 'Category', paramName: 'categoryId', inputType: 'dropdown' },
        { name: 'Status', paramName: 'statusId', inputType: 'status' },
      ])
      const formFields = [
        { id: 1, title: 'Category', paramName: 'categoryId', inputType: 'dropdown' },
        { id: 2, title: 'Status', paramName: 'statusId', inputType: 'status' },
      ]
      const wrapper = mountComponent({ modelValue: {}, formFields })
      expect(wrapper.vm.filteredRequestFieldOptions).toHaveLength(2)
    })

    it('returns all options when modelValue is empty object with no userField', () => {
      vi.mocked(getActionFields).mockReturnValue([
        { name: 'Category', paramName: 'categoryId', inputType: 'dropdown' },
      ])
      const wrapper = mountComponent({
        modelValue: { userField: '' },
        formFields: [{ id: 1, title: 'Category', paramName: 'categoryId', inputType: 'dropdown' }],
      })
      // empty string userField → returns all
      expect(wrapper.vm.filteredRequestFieldOptions).toHaveLength(1)
    })

    it('filters by matching inputType when userField is set to locationId', () => {
      vi.mocked(getActionFields).mockReturnValue([
        { name: 'Location', paramName: 'locationId', inputType: 'location' },
        { name: 'Status', paramName: 'statusId', inputType: 'status' },
      ])
      const wrapper = mountComponent({
        modelValue: { userField: 'locationId' },
        formFields: [
          { id: 1, title: 'Location', paramName: 'locationId', inputType: 'location' },
          { id: 2, title: 'Status', paramName: 'statusId', inputType: 'status' },
        ],
      })
      const filtered = wrapper.vm.filteredRequestFieldOptions
      expect(filtered).toHaveLength(1)
      expect(filtered[0].inputType).toBe('location')
    })

    it('filters by matching inputType when userField is set to departmentId', () => {
      vi.mocked(getActionFields).mockReturnValue([
        { name: 'Department', paramName: 'departmentId', inputType: 'department' },
        { name: 'Priority', paramName: 'priorityId', inputType: 'priority' },
      ])
      const wrapper = mountComponent({
        modelValue: { userField: 'departmentId' },
        formFields: [
          { id: 1, title: 'Department', paramName: 'departmentId', inputType: 'department' },
          { id: 2, title: 'Priority', paramName: 'priorityId', inputType: 'priority' },
        ],
      })
      const filtered = wrapper.vm.filteredRequestFieldOptions
      expect(filtered).toHaveLength(1)
      expect(filtered[0].inputType).toBe('department')
    })
  })

  describe('handleChange', () => {
    it('emits update:modelValue with merged object when change is partial', async () => {
      const wrapper = mountComponent({ modelValue: { userField: 'locationId', requestField: 'loc' } })
      wrapper.vm.handleChange({ requestField: 'dep' })
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        userField: 'locationId',
        requestField: 'dep',
      })
    })

    it('emits update:modelValue with new userField merged with existing', async () => {
      const wrapper = mountComponent({ modelValue: { requestField: 'oldField' } })
      wrapper.vm.handleChange({ userField: 'departmentId' })
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        requestField: 'oldField',
        userField: 'departmentId',
      })
    })

    it('handles empty modelValue gracefully', () => {
      const wrapper = mountComponent({ modelValue: {} })
      wrapper.vm.handleChange({ userField: 'locationId' })
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ userField: 'locationId' })
    })
  })
})
