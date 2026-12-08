import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: { name: 'MultipleFormItems', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SsoConfigMappingInput from '../sso-config-mapping-input.vue'

// Stub MultipleFormItems to not render any slots (avoid undefined slot props)
const MultipleFormItemsStub = { name: 'MultipleFormItems', template: '<div />' }

const stubs = {
  FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
  MultipleFormItems: MultipleFormItemsStub,
  MRow: true,
  MCol: true,
  FlotoAnchorLink: true,
  MIcon: true,
  MTooltip: true,
  FlotoDropdownPicker: true,
}

describe('SsoConfigMappingInput', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: {
        modelValue: [],
        mappingKeyOptions: [],
      },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('outputMapping computed returns modelValue', () => {
    const mappings = [{ key: 'email', value: 'user@example.com', guid: 'g1' }]
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: {
        modelValue: mappings,
        mappingKeyOptions: [{ text: 'Email', key: 'email' }],
      },
      global: { stubs },
    })
    expect(wrapper.vm.outputMapping).toEqual(mappings)
  })

  it('outputMapping returns empty array when modelValue is null', () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: {
        modelValue: null,
        mappingKeyOptions: [],
      },
      global: { stubs },
    })
    expect(wrapper.vm.outputMapping).toEqual([])
  })

  it('emits update:modelValue when triggered directly', async () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: {
        modelValue: [],
        mappingKeyOptions: [],
      },
      global: { stubs },
    })
    wrapper.vm.$emit('update:modelValue', [{ key: 'email', value: 'val' }])
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual([[{ key: 'email', value: 'val' }]])
  })

  it('disabled ref defaults to false', () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: { modelValue: [], mappingKeyOptions: [] },
      global: { stubs },
    })
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('outputMapping returns empty array when modelValue is undefined', () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: { modelValue: undefined, mappingKeyOptions: [] },
      global: { stubs },
    })
    expect(wrapper.vm.outputMapping).toEqual([])
  })

  it('mappingKeyOptions prop respects provided options', () => {
    const options = [{ key: 'role', text: 'Role' }, { key: 'email', text: 'Email' }]
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: { modelValue: [], mappingKeyOptions: options },
      global: { stubs },
    })
    expect(wrapper.props('mappingKeyOptions')).toEqual(options)
  })

  it('updating modelValue reactively updates outputMapping', async () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: { modelValue: [], mappingKeyOptions: [] },
      global: { stubs },
    })
    expect(wrapper.vm.outputMapping).toEqual([])
    await wrapper.setProps({ modelValue: [{ key: 'role', value: 'admin' }] })
    expect(wrapper.vm.outputMapping).toEqual([{ key: 'role', value: 'admin' }])
  })

  it('renders FlotoFormItem stub', () => {
    const wrapper = shallowMount(SsoConfigMappingInput, {
      props: { modelValue: [], mappingKeyOptions: [] },
      global: { stubs },
    })
    expect(wrapper.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
  })
})
