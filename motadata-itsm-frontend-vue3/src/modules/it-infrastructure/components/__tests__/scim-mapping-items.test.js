import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: { name: 'MultipleFormItems', template: '<div />' },
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

import { shallowMount } from '@vue/test-utils'
import ScimMappingItems from '../scim-mapping-items.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'

const MultipleFormItemsStub = {
  name: 'MultipleFormItems',
  template: '<div />',
}

const defaultProps = {
  provisioningType: 'user',
  modelValue: [],
  mappingOptions: [],
  canAdd: false,
}

const mountScim = (props = {}) =>
  shallowMount(ScimMappingItems, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        MultipleFormItems: MultipleFormItemsStub,
      },
    },
  })

describe('ScimMappingItems', () => {
  it('renders without errors', () => {
    const wrapper = mountScim()
    expect(wrapper.exists()).toBe(true)
  })

  it('mappingItems computed returns modelValue', () => {
    const items = [{ key: 'field1', value: 'val1', canEdit: false, guid: 'g1' }]
    const wrapper = mountScim({ modelValue: items })
    expect(wrapper.vm.mappingItems).toEqual(items)
  })

  it('availableOptions marks matched keys as disabled', () => {
    const items = [{ key: 'field1', value: 'val1', canEdit: false, guid: 'g1' }]
    const mappingOptions = [
      { key: 'field1', id: 10, title: 'Field One' },
      { key: 'field2', id: 11, title: 'Field Two' },
    ]
    const wrapper = mountScim({ modelValue: items, mappingOptions })
    const opts = wrapper.vm.availableOptions
    expect(opts.find((o) => o.key === 'field1').disabled).toBe(true)
    expect(opts.find((o) => o.key === 'field2').disabled).toBe(false)
  })

  it('emits update:modelValue on handleMappingChange', () => {
    const wrapper = mountScim()
    const newItems = [{ key: 'x', value: 'y', canEdit: true, guid: 'abc' }]
    wrapper.vm.handleMappingChange(newItems)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newItems])
  })

  it('copyText calls copyToClipboard and sets copiedText to true', () => {
    const wrapper = mountScim()
    wrapper.vm.copyText('some-value')
    expect(copyToClipboard).toHaveBeenCalledWith('some-value')
    expect(wrapper.vm.copiedText).toBe(true)
  })

  describe('defaultMappingData', () => {
    it('returns a fresh mapping object with generated guid', () => {
      const wrapper = mountScim()
      const data = wrapper.vm.$.setupState.defaultMappingData()
      expect(data).toEqual({
        key: '',
        canEdit: true,
        value: '',
        guid: 'test-guid',
      })
    })
  })

  describe('isDropdownDisabled', () => {
    it('returns false when item has no key', () => {
      const wrapper = mountScim()
      expect(wrapper.vm.$.setupState.isDropdownDisabled({})).toBe(false)
      expect(wrapper.vm.$.setupState.isDropdownDisabled({ key: '' })).toBe(false)
    })

    it('returns disabled flag from matching option', () => {
      const items = [{ key: 'field1', value: 'val1', canEdit: false, guid: 'g1' }]
      const mappingOptions = [
        { key: 'field1', id: 10, title: 'Field One' },
        { key: 'field2', id: 11, title: 'Field Two' },
      ]
      const wrapper = mountScim({ modelValue: items, mappingOptions })
      // field1 is matched in modelValue, so it's disabled in availableOptions
      expect(wrapper.vm.$.setupState.isDropdownDisabled({ key: 'field1' })).toBe(true)
    })

    it('returns false when key has no matching option', () => {
      const wrapper = mountScim({ mappingOptions: [{ key: 'a', id: 1, title: 'A' }] })
      expect(wrapper.vm.$.setupState.isDropdownDisabled({ key: 'missing' })).toBe(false)
    })
  })

  describe('handleDropdownChange', () => {
    it('builds value from selected option title with spaces replaced by underscores', () => {
      const wrapper = mountScim({
        mappingOptions: [{ key: 'name_field', id: 1, title: 'Display Name Title' }],
      })
      const updateCallback = vi.fn()
      const item = { key: '', value: '', canEdit: true, guid: 'g1' }
      wrapper.vm.$.setupState.handleDropdownChange('name_field', item, updateCallback)
      expect(updateCallback).toHaveBeenCalledWith({
        key: 'name_field',
        value: 'urn:ietf:params:scim:schemas:extension:motadata:2.0:User:Display_Name_Title',
        canEdit: true,
        guid: 'g1',
      })
    })

    it('matches by id when key does not match', () => {
      const wrapper = mountScim({
        mappingOptions: [{ key: 'k1', id: 42, title: 'ById' }],
      })
      const updateCallback = vi.fn()
      wrapper.vm.$.setupState.handleDropdownChange(42, { canEdit: true }, updateCallback)
      expect(updateCallback.mock.calls[0][0].value).toContain(':User:ById')
    })

    it('sets value to empty when selectedValue is falsy', () => {
      const wrapper = mountScim({ mappingOptions: [] })
      const updateCallback = vi.fn()
      wrapper.vm.$.setupState.handleDropdownChange(null, { canEdit: true }, updateCallback)
      expect(updateCallback.mock.calls[0][0].value).toBe('')
    })

    it('uses custom scimAttributePrefix when provided', () => {
      const wrapper = mountScim({
        mappingOptions: [{ key: 'k', id: 1, title: 'Title' }],
        scimAttributePrefix: 'custom-prefix-',
      })
      const updateCallback = vi.fn()
      wrapper.vm.$.setupState.handleDropdownChange('k', { canEdit: true }, updateCallback)
      expect(updateCallback.mock.calls[0][0].value).toBe('custom-prefix-Title')
    })

    it('handles option missing title gracefully', () => {
      const wrapper = mountScim({
        mappingOptions: [{ key: 'k', id: 1 }],
      })
      const updateCallback = vi.fn()
      wrapper.vm.$.setupState.handleDropdownChange('k', { canEdit: true }, updateCallback)
      // Title becomes '' → value is prefix + ''
      expect(updateCallback.mock.calls[0][0].value).toBe(
        'urn:ietf:params:scim:schemas:extension:motadata:2.0:User:'
      )
    })
  })

  describe('availableOptions matching variants', () => {
    it('matches by numeric id', () => {
      const items = [{ key: 10, value: '', canEdit: true, guid: 'g1' }]
      const mappingOptions = [
        { key: 'a', id: 10, title: 'A' },
        { key: 'b', id: 11, title: 'B' },
      ]
      const wrapper = mountScim({ modelValue: items, mappingOptions })
      const opts = wrapper.vm.availableOptions
      expect(opts.find((o) => o.id === 10).disabled).toBe(true)
      expect(opts.find((o) => o.id === 11).disabled).toBe(false)
    })

    it('matches when item.key is a string of a numeric option key', () => {
      const items = [{ key: '11', value: '', canEdit: true, guid: 'g1' }]
      const mappingOptions = [
        { key: 10, id: 10, title: 'A' },
        { key: 11, id: 11, title: 'B' },
      ]
      const wrapper = mountScim({ modelValue: items, mappingOptions })
      const opts = wrapper.vm.availableOptions
      expect(opts.find((o) => o.key === 11).disabled).toBe(true)
    })

    it('returns [] when mappingOptions prop is null/undefined', () => {
      const wrapper = mountScim({ mappingOptions: undefined })
      expect(wrapper.vm.availableOptions).toEqual([])
    })
  })

  it('mappingItems computed returns [] when modelValue is falsy', () => {
    const wrapper = mountScim({ modelValue: null })
    expect(wrapper.vm.mappingItems).toEqual([])
  })
})
