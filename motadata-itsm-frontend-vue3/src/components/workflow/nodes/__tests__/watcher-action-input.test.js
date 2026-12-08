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
vi.mock('@utils/id', () => ({
  generateId: () => 'mock-guid',
}))

import WatcherActionInput from '../action/watcher-action/watcher-action-input.vue'

const mockEnsurePickerData = vi.fn()

function createWrapper(propsOverrides = {}, canvasCtxOverrides = {}) {
  return shallowMount(WatcherActionInput, {
    props: {
      modelValue: {},
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: { id: 'n1' },
          nodes: [],
          connections: [],
          ensurePickerData: mockEnsurePickerData,
          ...canvasCtxOverrides,
        },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'vid', 'rules', 'modelValue'] },
        SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>', props: ['modelValue'] },
        ReferenceFieldSelector: { template: '<div />' },
        FlotoTechnicianPicker: { template: '<div />' },
        FlotoTechnicianGroupPicker: { template: '<div />' },
        MSelect: { template: '<select />' },
        LoopExecutionReferenceSelector: { template: '<div />' },
      },
    },
  })
}

describe('WatcherActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = WatcherActionInput.name || WatcherActionInput.__name
    expect(name).toBe('WatcherActionInput')
  })

  it('calls ensurePickerData on mount', () => {
    createWrapper()
    expect(mockEnsurePickerData).toHaveBeenCalledWith(['technician', 'technicianGroup'])
  })

  it('technicians computed getter returns value from modelValue', () => {
    const wrapper = createWrapper({ modelValue: { technicians: [1, 2] } })
    expect(wrapper.vm.technicians).toEqual([1, 2])
  })

  it('technicians computed getter returns undefined when empty', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.technicians).toBeUndefined()
  })

  it('technicians setter emits update:modelValue', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.technicians = [5, 6]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].technicians).toEqual([5, 6])
  })

  it('technicianGroups computed getter returns value from modelValue', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: [10] } })
    expect(wrapper.vm.technicianGroups).toEqual([10])
  })

  it('technicianGroups setter emits update:modelValue', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.technicianGroups = [20]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].technicianGroups).toEqual([20])
  })

  it('techniciansValueOriginType returns direct by default', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.techniciansValueOriginType).toBe('direct')
  })

  it('techniciansValueOriginType returns explicit type when set', () => {
    const wrapper = createWrapper({ modelValue: { techniciansValueOriginType: 'reference' } })
    expect(wrapper.vm.techniciansValueOriginType).toBe('reference')
  })

  it('techniciansValueOriginType returns reference when string contains ReferenceValueRest', () => {
    const wrapper = createWrapper({ modelValue: { technicians: '$.ReferenceValueRest.field' } })
    expect(wrapper.vm.techniciansValueOriginType).toBe('reference')
  })

  it('setTechniciansValueOriginType emits update:modelValue with type', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.setTechniciansValueOriginType('reference')
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].techniciansValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns direct by default', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns reference when string contains ReferenceValueRest', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: '$.ReferenceValueRest.field' } })
    expect(wrapper.vm.technicianGroupsValueOriginType).toBe('reference')
  })

  it('setTechnicianGroupsValueOriginType emits update:modelValue with type', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.setTechnicianGroupsValueOriginType('expression')
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].technicianGroupsValueOriginType).toBe('expression')
  })

  it('techniciansValidation requires technicians when no groups selected', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.techniciansValidation).toEqual({ required: true })
  })

  it('techniciansValidation not required when groups are selected', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: [1, 2] } })
    expect(wrapper.vm.techniciansValidation).toEqual({ required: false })
  })

  it('techniciansValidation not required when groups is a truthy string', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: '$.ReferenceValueRest' } })
    expect(wrapper.vm.techniciansValidation).toEqual({ required: false })
  })

  it('technicianGroupsValidation requires groups when no technicians selected', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.technicianGroupsValidation).toEqual({ required: true })
  })

  it('technicianGroupsValidation not required when technicians are selected', () => {
    const wrapper = createWrapper({ modelValue: { technicians: [3] } })
    expect(wrapper.vm.technicianGroupsValidation).toEqual({ required: false })
  })

  it('handles null modelValue gracefully', () => {
    const wrapper = createWrapper({ modelValue: null })
    expect(wrapper.vm.technicians).toBeUndefined()
    expect(wrapper.vm.technicianGroups).toBeUndefined()
    expect(wrapper.vm.techniciansValueOriginType).toBe('direct')
    expect(wrapper.vm.technicianGroupsValueOriginType).toBe('direct')
  })

  it('techniciansValidation not required when technicianGroups is truthy non-array', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: 'some-value' } })
    expect(wrapper.vm.techniciansValidation).toEqual({ required: false })
  })

  it('techniciansValidation required when technicianGroups is empty array', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: [] } })
    expect(wrapper.vm.techniciansValidation).toEqual({ required: true })
  })

  it('technicianGroupsValidation not required when technicians is a truthy string', () => {
    const wrapper = createWrapper({ modelValue: { technicians: '$.ReferenceValueRest.field' } })
    expect(wrapper.vm.technicianGroupsValidation).toEqual({ required: false })
  })

  it('technicianGroupsValueOriginType returns explicit type when set in modelValue', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroupsValueOriginType: 'expression' } })
    expect(wrapper.vm.technicianGroupsValueOriginType).toBe('expression')
  })

  it('handles canvasContext without ensurePickerData', () => {
    const wrapper = createWrapper({}, { ensurePickerData: undefined })
    expect(wrapper.exists()).toBe(true)
  })

  it('technicians setter preserves existing technicianGroups', async () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: [10] } })
    wrapper.vm.technicians = [1, 2]
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].technicians).toEqual([1, 2])
    expect(emitted[0][0].technicianGroups).toEqual([10])
  })

  it('technicianGroups setter preserves existing technicians', async () => {
    const wrapper = createWrapper({ modelValue: { technicians: [5] } })
    wrapper.vm.technicianGroups = [20, 30]
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].technicianGroups).toEqual([20, 30])
    expect(emitted[0][0].technicians).toEqual([5])
  })

  it('setTechniciansValueOriginType preserves other fields', async () => {
    const wrapper = createWrapper({ modelValue: { technicians: [1], technicianGroups: [2] } })
    wrapper.vm.setTechniciansValueOriginType('expression')
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].techniciansValueOriginType).toBe('expression')
    expect(emitted[0][0].technicians).toEqual([1])
  })

  it('techniciansValidation required when technicianGroups is null', () => {
    const wrapper = createWrapper({ modelValue: { technicianGroups: null } })
    expect(wrapper.vm.techniciansValidation).toEqual({ required: true })
  })

  it('technicianGroupsValidation required when technicians is empty array', () => {
    const wrapper = createWrapper({ modelValue: { technicians: [] } })
    expect(wrapper.vm.technicianGroupsValidation).toEqual({ required: true })
  })
})
