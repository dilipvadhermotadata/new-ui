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
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
  },
}))

import GetRecordInput from '../action/get-record/get-record-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(GetRecordInput, {
    props: {
      modelValue: {},
      sortOptions: [{ value: 'id', label: 'ID' }],
      qualificationOptions: [],
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            id: 'n1',
            attributes: { nodeActionPropKey: 'get_record', nodeActionCategory: { key: 'request' } },
          },
          nodes: [],
          connections: [],
        },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'vid', 'rules', 'modelValue'] },
        SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>', props: ['modelValue'] },
        ReferenceFieldSelector: { template: '<div />' },
        MSelect: { template: '<select />' },
        MInput: { template: '<input />' },
        LoopExecutionReferenceSelector: { template: '<div />' },
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        FlotoDropdownPicker: { template: '<div />', props: ['modelValue'] },
        IfElseList: { template: '<div />', props: ['modelValue'] },
      },
    },
  })
}

describe('GetRecordInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = GetRecordInput.name || GetRecordInput.__name
    expect(name).toBeTruthy()
  })

  it('initializes formData with default values', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.formData.sortBy).toBe('id')
    expect(wrapper.vm.formData.sortByOrder).toBe('asc')
    expect(wrapper.vm.formData.fetchLimit).toBe(1)
  })

  it('formData uses values from modelValue when provided', () => {
    const wrapper = createWrapper({
      modelValue: { sortBy: 'name', sortByOrder: 'desc', fetchLimit: 5, condition: { groups: [{ id: 1 }], operators: ['AND'] } },
    })
    expect(wrapper.vm.formData.sortBy).toBe('name')
    expect(wrapper.vm.formData.sortByOrder).toBe('desc')
    expect(wrapper.vm.formData.fetchLimit).toBe(5)
  })

  it('emitChange emits update:modelValue with current formData', async () => {
    const wrapper = createWrapper({ modelValue: { sortBy: 'id', sortByOrder: 'asc' } })
    wrapper.vm.emitChange()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].sortBy).toBe('id')
  })

  it('handleChange updates condition and emits', async () => {
    const wrapper = createWrapper({ modelValue: { sortBy: 'id' } })
    const newCondition = { groups: [{ id: 'g1' }], operators: ['AND'] }
    wrapper.vm.handleChange(newCondition)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.condition).toEqual(newCondition)
    expect(wrapper.vm.formData.conditionType).toBe('qualification')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('handleDescriptionChange emits description-change', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleDescriptionChange('Some description')
    expect(wrapper.emitted('description-change')).toBeTruthy()
    expect(wrapper.emitted('description-change')[0][0]).toBe('Some description')
  })

  it('formData defaults sortBy to id when not provided', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.formData.sortBy).toBe('id')
  })

  it('formData defaults fetchLimit to 1 when not provided', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.formData.fetchLimit).toBe(1)
  })

  it('handleChange sets conditionType to qualification', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.handleChange({ groups: [{ id: 'g1', conditions: [] }], operators: [] })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.conditionType).toBe('qualification')
  })

  it('moduleName resolves asset sub-types to asset', () => {
    const wrapper = shallowMount(GetRecordInput, {
      props: {
        modelValue: {},
        sortOptions: [],
        qualificationOptions: [],
      },
      global: {
        provide: {
          canvasContext: {
            selectedNode: { id: 'n1', moduleName: 'asset_hardware', attributes: {} },
            nodes: [],
            connections: [],
          },
          workflowContext: { moduleName: 'request' },
        },
        stubs: {
          FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'vid', 'rules', 'modelValue'] },
          FlotoDropdownPicker: { template: '<div />', props: ['modelValue'] },
          IfElseList: { template: '<div />', props: ['modelValue'] },
        },
      },
    })
    expect(wrapper.vm.moduleName).toBe('asset')
  })
})
