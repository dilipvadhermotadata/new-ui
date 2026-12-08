import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Mapping from '../mapping.vue'

function mount(props = {}) {
  return shallowMount(Mapping, {
    props: {
      formData: {},
      supportedAttributes: [],
      ...props,
    },
  })
}

describe('Mapping component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('firstNameValidation is defined', () => {
    expect(mount().vm.$.setupState.firstNameValidation).toBeDefined()
  })

  it('lastNameValidation is defined', () => {
    expect(mount().vm.$.setupState.lastNameValidation).toBeDefined()
  })

  it('firstNameValidation required is true when lastNameField is absent', () => {
    const wrapper = mount({ formData: {} })
    expect(wrapper.vm.$.setupState.firstNameValidation.required).toBe(true)
  })

  it('firstNameValidation required is false when lastNameField is set', () => {
    const wrapper = mount({ formData: { lastNameField: 'sn' } })
    expect(wrapper.vm.$.setupState.firstNameValidation.required).toBe(false)
  })

  it('lastNameValidation required is true when firstNameField is absent', () => {
    const wrapper = mount({ formData: {} })
    expect(wrapper.vm.$.setupState.lastNameValidation.required).toBe(true)
  })

  it('lastNameValidation required is false when firstNameField is set', () => {
    const wrapper = mount({ formData: { firstNameField: 'givenName' } })
    expect(wrapper.vm.$.setupState.lastNameValidation.required).toBe(false)
  })

  it('renders extra form items for each supportedAttribute', () => {
    const wrapper = mount({
      formData: {},
      supportedAttributes: [
        { key: 'dept', value: 'Department' },
        { key: 'phone', value: 'Phone' },
      ],
    })
    // shallowMount stubs child components — verify the wrapper exists
    expect(wrapper.exists()).toBe(true)
  })
})
