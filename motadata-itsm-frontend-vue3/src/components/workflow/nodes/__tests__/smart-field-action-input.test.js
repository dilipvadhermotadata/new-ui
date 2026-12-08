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
vi.mock('@modules/smart-suggestions/smart-suggestions-api', () => ({
  smartSuggestionsSupportedDataApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@modules/smart-suggestions/helpers/utils', () => ({
  availableSmartFields: ['priority', 'category', 'status'],
}))

import SmartFieldActionInput from '../action/smart-field-action/smart-field-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(SmartFieldActionInput, {
    props: {
      modelValue: {},
      moduleName: 'request',
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, nodes: [], connections: [] },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'vid', 'rules', 'modelValue'] },
        SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>', props: ['modelValue'] },
        ReferenceFieldSelector: { template: '<div />' },
        MSelect: { template: '<select />' },
        MInput: { template: '<input />' },
      },
    },
  })
}

describe('SmartFieldActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = SmartFieldActionInput.name || SmartFieldActionInput.__name
    expect(name).toBeTruthy()
  })

  it('fields computed getter returns modelValue.fields', () => {
    const wrapper = createWrapper({ modelValue: { fields: ['f1', 'f2'] } })
    expect(wrapper.vm.fields).toEqual(['f1', 'f2'])
  })

  it('fields computed getter returns undefined when modelValue is empty', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.fields).toBeUndefined()
  })

  it('fields computed setter emits update:modelValue', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.fields = ['priority', 'category']
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].fields).toEqual(['priority', 'category'])
  })

  it('fields setter preserves existing modelValue properties', async () => {
    const wrapper = createWrapper({ modelValue: { existingProp: 'keep' } })
    wrapper.vm.fields = ['f1']
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].existingProp).toBe('keep')
    expect(emitted[0][0].fields).toEqual(['f1'])
  })
})
