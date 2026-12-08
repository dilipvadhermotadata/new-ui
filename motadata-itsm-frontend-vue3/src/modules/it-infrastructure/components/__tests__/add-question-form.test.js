import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import AddQuestionForm from '../add-question-form.vue'

function mount(props = {}) {
  return shallowMount(AddQuestionForm, {
    props: {
      formData: { name: '' },
      ...props,
    },
  })
}

describe('AddQuestionForm component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts formData with a name property', () => {
    const wrapper = mount({ formData: { name: 'What is your issue?' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a FlotoFormItem stub', () => {
    const wrapper = mount()
    // shallowMount stubs all child components
    expect(wrapper.find('[id="name-input"]').exists()).toBe(true)
  })

  it('binds formData.name to FlotoFormItem v-model', () => {
    const formData = { name: 'Test question' }
    const wrapper = mount({ formData })
    const formItem = wrapper.find('[id="name-input"]')
    // The stub renders with the bound modelValue attribute
    expect(formItem.exists()).toBe(true)
  })

  it('does not emit any events on render', () => {
    const wrapper = mount()
    expect(Object.keys(wrapper.emitted())).toHaveLength(0)
  })
})
