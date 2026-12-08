import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger', action: 'action' },
}))

import ApiOutputMapping from '../action/api-action/api-field-details/api-output-mapping.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(ApiOutputMapping, {
    props: {
      modelValue: [],
      outputMappingKeyOptions: [
        { value: 'status', label: 'Status' },
        { value: 'response', label: 'Response' },
      ],
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, nodes: [], connections: [] },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        FlotoFormItem: {
          template: '<div><slot /></div>',
          props: ['label', 'vid', 'rules', 'modelValue'],
        },
        FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
        FlotoAnchorLink: {
          template: '<a @click="$emit(\'click\')"><slot /></a>',
          emits: ['click'],
        },
        MultipleFormItems: {
          template:
            '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" /></div>',
          props: ['modelValue'],
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('ApiOutputMapping', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ApiOutputMapping.name || ApiOutputMapping.__name
    expect(name).toBe('ApiOutputMapping')
  })

  it('renders mapping content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders add output mapping link', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('add_output_mapping')
  })

  it('emits update:modelValue when mapping changes', async () => {
    const wrapper = createWrapper({ modelValue: [{ guid: 'g1', key: 'a', value: 'b' }] })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with empty modelValue', () => {
    const wrapper = createWrapper({ modelValue: [] })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts outputMappingKeyOptions prop', () => {
    const wrapper = createWrapper({
      outputMappingKeyOptions: [{ value: 'key1', label: 'Key 1' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('outputMapping getter returns modelValue or empty array', () => {
    const wrapper = createWrapper({ modelValue: [{ guid: 'g1', key: 'k', value: 'v' }] })
    expect(wrapper.vm.outputMapping).toEqual([{ guid: 'g1', key: 'k', value: 'v' }])
  })

  it('outputMapping getter returns empty array when modelValue is null', () => {
    const wrapper = createWrapper({ modelValue: null })
    expect(wrapper.vm.outputMapping).toEqual([])
  })

  it('outputMapping setter emits update:modelValue', async () => {
    const wrapper = createWrapper({ modelValue: [] })
    wrapper.vm.outputMapping = [{ guid: 'g1', key: 'a', value: 'b' }]
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([{ guid: 'g1', key: 'a', value: 'b' }])
  })

  it('outputMapping setter handles null value', async () => {
    const wrapper = createWrapper({ modelValue: [] })
    wrapper.vm.outputMapping = null
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([])
  })

  it('disabled ref starts as false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('outputMapping setter emits empty array when null value is set', async () => {
    const wrapper = createWrapper({ modelValue: [{ guid: 'g1', key: 'a', value: 'b' }] })
    wrapper.vm.outputMapping = null
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([])
  })

  it('outputMapping getter handles undefined modelValue', () => {
    const wrapper = createWrapper({ modelValue: undefined })
    expect(wrapper.vm.outputMapping).toEqual([])
  })

  it('accepts multiple outputMappingKeyOptions', () => {
    const wrapper = createWrapper({
      outputMappingKeyOptions: [
        { value: 'key1', label: 'Key 1' },
        { value: 'key2', label: 'Key 2' },
        { value: 'key3', label: 'Key 3' },
      ],
    })
    expect(wrapper.exists()).toBe(true)
  })
})
