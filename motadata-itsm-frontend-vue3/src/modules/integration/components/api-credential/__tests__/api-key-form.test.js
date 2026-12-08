import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

import ApiKeyForm from '../api-key-form.vue'

describe('ApiKeyForm', () => {
  const defaultProps = { modelValue: { key: 'X-API-Key', value: 'abc123' } }

  function createWrapper(props = {}) {
    return shallowMount(ApiKeyForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('reflects modelValue in formValue getter', () => {
    const wrapper = createWrapper({ modelValue: { key: 'my-key', value: 'val' } })
    expect(wrapper.vm.$.setupState.formValue).toEqual({ key: 'my-key', value: 'val' })
  })

  it('emits update:modelValue when formValue setter is called', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.formValue = { key: 'new-key', value: 'new-val' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ key: 'new-key', value: 'new-val' })
  })
  describe('v-model bindings', () => {
    // Both FlotoFormItems carry id="user-name-input" in the source, so the label
    // is the only reliable discriminator here.
    const findByLabel = (wrapper, label) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('label') === label)

    it('key FlotoFormItem: update:modelValue writes formValue.key', async () => {
      const wrapper = createWrapper()
      await findByLabel(wrapper, 'key').vm.$emit('update:modelValue', 'X-New-Key')
      expect(wrapper.props('modelValue').key).toBe('X-New-Key')
    })

    it('value FlotoFormItem: update:modelValue writes formValue.value', async () => {
      const wrapper = createWrapper()
      await findByLabel(wrapper, 'value').vm.$emit('update:modelValue', 'newsecret')
      expect(wrapper.props('modelValue').value).toBe('newsecret')
    })
  })
})
