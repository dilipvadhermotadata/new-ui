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

import GetRecordsInput from '../action/get-records/get-records-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(GetRecordsInput, {
    props: {
      modelValue: { sortBy: 'id', sortByOrder: 'asc', fetchLimit: 1, condition: { groups: [], operators: [] } },
      sortOptions: [{ value: 'id', label: 'ID' }],
      qualificationOptions: [],
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            id: 'n1',
            moduleName: 'request',
            attributes: { nodeActionPropKey: 'get_records', nodeActionCategory: { key: 'request' } },
          },
          nodes: [],
          connections: [],
        },
        workflowContext: { moduleName: 'request', workflow: { type: 'event_based', moduleName: 'request' } },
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
        MInputNumber: { template: '<input type="number" />', props: ['modelValue'] },
      },
    },
  })
}

describe('GetRecordsInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = GetRecordsInput.name || GetRecordsInput.__name
    expect(name).toBeTruthy()
  })

  it('initializes formData with provided modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData.sortBy).toBe('id')
    expect(wrapper.vm.formData.sortByOrder).toBe('asc')
    expect(wrapper.vm.formData.fetchLimit).toBe(1)
  })

  it('emitChange emits update:modelValue', async () => {
    const wrapper = createWrapper()
    wrapper.vm.emitChange()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].sortBy).toBe('id')
  })

  it('handleChange updates condition and sets conditionType', async () => {
    const wrapper = createWrapper()
    const newCondition = { groups: [{ id: 'g1' }], operators: ['OR'] }
    wrapper.vm.handleChange(newCondition)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.condition).toEqual(newCondition)
    expect(wrapper.vm.formData.conditionType).toBe('qualification')
  })

  it('handleDescriptionChange emits description-change', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleDescriptionChange('New description')
    expect(wrapper.emitted('description-change')).toBeTruthy()
    expect(wrapper.emitted('description-change')[0][0]).toBe('New description')
  })

  it('moduleName returns node moduleName when not asset sub-type', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.moduleName).toBeTruthy()
  })

  it('subModuleName returns node moduleName', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.subModuleName).toBeTruthy()
  })

  it('formData defaults sortByOrder to asc', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.formData.sortByOrder).toBe('asc')
  })

  it('formData preserves fetchLimit from modelValue', () => {
    const wrapper = createWrapper({ modelValue: { fetchLimit: 10 } })
    expect(wrapper.vm.formData.fetchLimit).toBe(10)
  })

  it('handleChange sets conditionType to qualification', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleChange({ groups: [{ id: 'g1' }], operators: ['AND'] })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.conditionType).toBe('qualification')
  })
})
