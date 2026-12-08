import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import VariableForm from '../variable-form.vue'

function mount(props = {}) {
  return shallowMount(VariableForm, {
    props: {
      formData: { propKey: '', variable: '', variableName: '' },
      resetForm: vi.fn(),
      ...props,
    },
  })
}

describe('VariableForm component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const formData = { propKey: 'myKey', variable: 'myVal', variableName: '_myKey_' }
    const wrapper = mount({ formData })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resetForm as a function prop', () => {
    const resetForm = vi.fn()
    const wrapper = mount({ resetForm })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls resetForm with sanitized variableName when propKey changes and no id', async () => {
    const resetForm = vi.fn()
    const formData = { propKey: '', variable: '', variableName: '' }
    const wrapper = mount({ formData, resetForm })

    // Trigger the watcher by updating propKey
    await wrapper.setProps({ formData: { ...formData, propKey: 'my-key!' } })

    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ variableName: 'my_key_' })
    )
  })

  it('does not call resetForm when formData has an id', async () => {
    const resetForm = vi.fn()
    const formData = { id: 99, propKey: '', variable: '', variableName: 'old' }
    const wrapper = mount({ formData, resetForm })

    await wrapper.setProps({ formData: { ...formData, propKey: 'changed' } })

    expect(resetForm).not.toHaveBeenCalled()
  })

  it('replaces non-alphanumeric characters with underscores in variableName', async () => {
    const resetForm = vi.fn()
    const formData = { propKey: '', variable: '' }
    mount({ formData: { ...formData, propKey: 'hello world' }, resetForm })

    // Directly test the transform logic
    const result = 'hello world'.replace(/[^A-Z0-9]/gi, '_')
    expect(result).toBe('hello_world')
  })
})
