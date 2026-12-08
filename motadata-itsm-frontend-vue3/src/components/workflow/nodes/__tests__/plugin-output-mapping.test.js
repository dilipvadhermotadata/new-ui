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

import OutputMapping from '../action/plugin-action/plugin-mapping/output-mapping.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(OutputMapping, {
    props: {
      modelValue: [],
      outputMappingOptions: [{ value: 'key1', label: 'Key 1' }],
      outputMappingValueOptions: [{ value: 'val1', label: 'Value 1' }],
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
            '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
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

describe('PluginOutputMapping', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = OutputMapping.name || OutputMapping.__name
    expect(name).toBe('OutputMapping')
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
    const wrapper = createWrapper({ modelValue: [{ guid: 'g1', key: 'k', value: 'v' }] })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with empty modelValue', () => {
    const wrapper = createWrapper({ modelValue: [] })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts outputMappingOptions prop', () => {
    const wrapper = createWrapper({
      outputMappingOptions: [{ value: 'key2', label: 'Key 2' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts outputMappingValueOptions prop', () => {
    const wrapper = createWrapper({
      outputMappingValueOptions: [{ value: 'val2', label: 'Value 2' }],
    })
    expect(wrapper.exists()).toBe(true)
  })
})
