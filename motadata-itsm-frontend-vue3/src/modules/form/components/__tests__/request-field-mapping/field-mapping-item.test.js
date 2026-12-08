import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import FieldMappingItem from '../../request-field-mapping/field-mapping-item.vue'

const defaultItem = { guid: 'test-guid', userField: '', requestField: '' }
const updateFn = vi.fn()
const removeFn = vi.fn()

describe('FieldMappingItem', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item: defaultItem, update: updateFn, remove: removeFn },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('userFieldModel getter returns item.userField', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: {
        item: { guid: 'g1', userField: 'fieldA', requestField: 'fieldB' },
        update: updateFn,
        remove: removeFn,
      },
    })
    expect(wrapper.vm.$.setupState.userFieldModel).toBe('fieldA')
  })

  it('requestFieldModel getter returns item.requestField', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: {
        item: { guid: 'g1', userField: 'fieldA', requestField: 'fieldB' },
        update: updateFn,
        remove: removeFn,
      },
    })
    expect(wrapper.vm.$.setupState.requestFieldModel).toBe('fieldB')
  })

  it('userFieldModel setter calls update with userField and clears requestField', () => {
    const update = vi.fn()
    const wrapper = shallowMount(FieldMappingItem, {
      props: {
        item: { guid: 'g1', userField: '', requestField: '' },
        update,
        remove: removeFn,
      },
    })
    // mock the ref so dummyChange doesn't throw
    wrapper.vm.$.setupState.requestFieldDropdownRef = { dummyChange: vi.fn() }
    wrapper.vm.$.setupState.userFieldModel = 'newUserField'
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ userField: 'newUserField', requestField: '' })
    )
  })

  it('requestFieldModel setter calls update with requestField', () => {
    const update = vi.fn()
    const wrapper = shallowMount(FieldMappingItem, {
      props: {
        item: { guid: 'g1', userField: 'fieldA', requestField: '' },
        update,
        remove: removeFn,
      },
    })
    wrapper.vm.$.setupState.requestFieldModel = 'newRequestField'
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ requestField: 'newRequestField' })
    )
  })

  it('filteredRequestFieldOptions returns all options when no userField selected', () => {
    const requestFieldOptions = [
      { key: 'r1', text: 'Request 1', inputType: 'text' },
      { key: 'r2', text: 'Request 2', inputType: 'dropdown' },
    ]
    const wrapper = shallowMount(FieldMappingItem, {
      props: {
        item: { guid: 'g1', userField: '', requestField: '' },
        update: updateFn,
        remove: removeFn,
        requestFieldOptions,
      },
    })
    expect(wrapper.vm.$.setupState.filteredRequestFieldOptions.length).toBe(2)
  })

  it('filteredRequestFieldOptions filters by inputType when userField is selected', () => {
    const userFieldOptions = [{ key: 'u1', text: 'User 1', inputType: 'text' }]
    const requestFieldOptions = [
      { key: 'r1', text: 'Request 1', inputType: 'text' },
      { key: 'r2', text: 'Request 2', inputType: 'dropdown' },
    ]
    const wrapper = shallowMount(FieldMappingItem, {
      props: {
        item: { guid: 'g1', userField: 'u1', requestField: '' },
        update: updateFn,
        remove: removeFn,
        userFieldOptions,
        requestFieldOptions,
      },
    })
    const filtered = wrapper.vm.$.setupState.filteredRequestFieldOptions
    expect(filtered.length).toBe(1)
    expect(filtered[0].inputType).toBe('text')
  })

  // ACF_001: URL is stored as text and Currency as number, so each pairs with its base
  // type in both directions rather than only with its own type.
  describe('url / currency interchangeability', () => {
    const requestFieldOptions = [
      { key: 'r1', text: 'Request Text', inputType: 'text' },
      { key: 'r2', text: 'Request URL', inputType: 'url' },
      { key: 'r3', text: 'Request Number', inputType: 'number' },
      { key: 'r4', text: 'Request Currency', inputType: 'currency' },
      { key: 'r5', text: 'Request Dropdown', inputType: 'dropdown' },
    ]
    const filteredFor = (userInputType) => {
      const wrapper = shallowMount(FieldMappingItem, {
        props: {
          item: { guid: 'g1', userField: 'u1', requestField: '' },
          update: updateFn,
          remove: removeFn,
          userFieldOptions: [{ key: 'u1', text: 'User Field', inputType: userInputType }],
          requestFieldOptions,
        },
      })
      return wrapper.vm.$.setupState.filteredRequestFieldOptions.map((o) => o.key)
    }

    it('offers both URL and text request fields for a user URL field', () => {
      expect(filteredFor('url')).toEqual(['r1', 'r2'])
    })

    it('offers both URL and text request fields for a user text field', () => {
      expect(filteredFor('text')).toEqual(['r1', 'r2'])
    })

    it('offers both Currency and number request fields for a user Currency field', () => {
      expect(filteredFor('currency')).toEqual(['r3', 'r4'])
    })

    it('offers both Currency and number request fields for a user number field', () => {
      expect(filteredFor('number')).toEqual(['r3', 'r4'])
    })

    it('keeps the text and number families apart', () => {
      expect(filteredFor('url')).not.toContain('r3')
      expect(filteredFor('currency')).not.toContain('r1')
    })

    it('leaves an unrelated type filtering on its own inputType', () => {
      expect(filteredFor('dropdown')).toEqual(['r5'])
    })
  })

  it('has default disabled prop as false', () => {
    const wrapper = shallowMount(FieldMappingItem, {
      props: { item: defaultItem, update: updateFn, remove: removeFn },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })
})
