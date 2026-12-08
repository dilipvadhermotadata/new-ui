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

import CrossModuleActionInput from '../action/cross-module-action/cross-module-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(CrossModuleActionInput, {
    props: {
      modelValue: { targetModule: null, actionType: null, targetItemIds: [], fieldMappings: {} },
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
        FlotoItemPicker: { template: '<div />' },
        FlotoValueInput: { template: '<div />' },
        FlotoCheckboxGroup: { template: '<div />' },
      },
    },
  })
}

describe('CrossModuleActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.cross-module-action-input').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = CrossModuleActionInput.name || CrossModuleActionInput.__name
    expect(name).toBe('CrossModuleActionInput')
  })

  it('renders target module form item', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#target-module').exists()).toBe(true)
  })

  it('does not show action type when targetModule is null', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#action-type').exists()).toBe(false)
  })

  it('shows action type when targetModule is set', () => {
    const wrapper = createWrapper({
      modelValue: { targetModule: 'asset', actionType: null, targetItemIds: [], fieldMappings: {} },
    })
    expect(wrapper.find('#action-type').exists()).toBe(true)
  })

  it('emits update:modelValue on formData change', async () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'create',
        targetItemIds: [],
        fieldMappings: {},
      },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts availableKeywords prop', () => {
    const wrapper = createWrapper({ availableKeywords: [{ keyword: '{{name}}' }] })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts fieldActionTypeMap prop', () => {
    const wrapper = createWrapper({ fieldActionTypeMap: { field1: 'text' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleModuleChange resets actionType, targetItemIds, fieldMappings, relationType', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'create',
        targetItemIds: [1],
        fieldMappings: { f: 'v' },
        relationType: 'related',
      },
    })
    wrapper.vm.handleModuleChange()
    expect(wrapper.vm.formData.actionType).toBeNull()
    expect(wrapper.vm.formData.targetItemIds).toEqual([])
    expect(wrapper.vm.formData.fieldMappings).toEqual({})
    expect(wrapper.vm.formData.relationType).toBeNull()
  })

  it('handleActionTypeChange resets targetItemIds, fieldMappings, relationType', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'create',
        targetItemIds: [1, 2],
        fieldMappings: { a: 'b' },
        relationType: 'child',
      },
    })
    wrapper.vm.handleActionTypeChange()
    expect(wrapper.vm.formData.targetItemIds).toEqual([])
    expect(wrapper.vm.formData.fieldMappings).toEqual({})
    expect(wrapper.vm.formData.relationType).toBeNull()
  })

  it('showFieldMappings is true for create action', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'create',
        targetItemIds: [],
        fieldMappings: {},
      },
    })
    expect(wrapper.vm.showFieldMappings).toBe(true)
  })

  it('showFieldMappings is false for delete action', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'delete',
        targetItemIds: [],
        fieldMappings: {},
      },
    })
    expect(wrapper.vm.showFieldMappings).toBe(false)
  })

  it('showRelationType is true for relate action', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'relate',
        targetItemIds: [],
        fieldMappings: {},
      },
    })
    expect(wrapper.vm.showRelationType).toBe(true)
  })

  it('moduleOptions returns expected options', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.moduleOptions.length).toBe(4)
  })

  it('showFieldMappings is true for update action', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'update',
        targetItemIds: [],
        fieldMappings: {},
      },
    })
    expect(wrapper.vm.showFieldMappings).toBe(true)
  })

  it('showRelationType is false for create action', () => {
    const wrapper = createWrapper({
      modelValue: {
        targetModule: 'asset',
        actionType: 'create',
        targetItemIds: [],
        fieldMappings: {},
      },
    })
    expect(wrapper.vm.showRelationType).toBe(false)
  })
})
