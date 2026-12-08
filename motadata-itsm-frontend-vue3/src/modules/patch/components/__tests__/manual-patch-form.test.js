import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('moment', () => ({ default: vi.fn(() => ({ valueOf: vi.fn(() => Date.now()) })) }))
vi.mock('@components/data-picker/patch-category-picker.vue', () => ({ default: { name: 'PatchCategoryPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-severity-picker.vue', () => ({ default: { name: 'PatchSeverityPicker', template: '<div />' } }))
vi.mock('@modules/patch/helpers/options-map', () => ({
  patchArchitectureOptions: vi.fn(() => [{ key: 'bit_64', text: '64-bit' }]),
  manualPatchplatform: vi.fn(() => [{ key: 'windows', text: 'Windows' }]),
  rebootBehaviourOptions: vi.fn(() => [{ key: 'yes', text: 'Yes' }]),
}))
vi.mock('@components/os-application-selection-component/os-application-selection-component.vue', () => ({
  default: { name: 'OsApplicationSelectionComponent', template: '<div />' },
}))
vi.mock('@utils/table', () => ({ calculateTableHeight: vi.fn((len) => len * 40 + 100) }))

import ManualPatchForm from '../manual-patch-form.vue'

describe('ManualPatchForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => shallowMount(ManualPatchForm, {
    props: { moduleName: 'patch', ...props },
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('formValue uses internal manualPatch when withSubmit=true', () => {
    const wrapper = mountComponent({ defaultValue: { platform: 'windows' } })
    expect(wrapper.vm.formValue.platform).toBe('windows')
  })

  it('handleFormSubmitted emits submit with formValue', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleFormSubmitted()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('exposes submit method', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('applicationTableHeight is computed', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.applicationTableHeight).toBe('number')
  })

  // --- Additional method/computed tests ---

  it('formValue uses modelValue when withSubmit=false', () => {
    const modelValue = { title: 'External Title', category: 'security' }
    const wrapper = mountComponent({ withSubmit: false, modelValue })
    expect(wrapper.vm.formValue.title).toBe('External Title')
  })

  it('formValue setter emits update:model-value when withSubmit=false', async () => {
    const modelValue = { title: 'Old' }
    const wrapper = mountComponent({ withSubmit: false, modelValue })
    wrapper.vm.formValue = { title: 'New' }
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ title: 'New' }])
  })

  it('formValue setter updates internal manualPatch when withSubmit=true', () => {
    const wrapper = mountComponent()
    wrapper.vm.formValue = { title: 'Internal Update' }
    expect(wrapper.vm.formValue.title).toBe('Internal Update')
  })

  it('handleFormSubmitted emits submit with the current formValue', () => {
    const wrapper = mountComponent({ defaultValue: { title: 'Test', severity: 'critical' } })
    wrapper.vm.handleFormSubmitted()
    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].title).toBe('Test')
    expect(emitted[0][0].severity).toBe('critical')
  })

  it('submit method is exposed and callable', () => {
    const wrapper = mountComponent()
    // submit is exposed via defineExpose
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('applicationTableHeight uses calculateTableHeight with osApplicationIds length', () => {
    const wrapper = mountComponent({
      modelValue: { osApplicationIds: [1, 2, 3] },
      defaultValue: { osApplicationIds: [1, 2, 3] },
    })
    const height = wrapper.vm.applicationTableHeight
    // calculateTableHeight(3) = 3*40+100 = 220, then + 100 = 320
    expect(height).toBe(320)
  })

  it('applicationTableHeight handles missing osApplicationIds', () => {
    const wrapper = mountComponent({ modelValue: {} })
    const height = wrapper.vm.applicationTableHeight
    // calculateTableHeight(0) = 0*40+100 = 100, then + 100 = 200
    expect(height).toBe(200)
  })

  it('manualPatch merges defaultValue and modelValue with modelValue taking priority', () => {
    const wrapper = mountComponent({
      defaultValue: { title: 'Default', severity: 'low' },
      modelValue: { title: 'Override' },
    })
    expect(wrapper.vm.formValue.title).toBe('Override')
    expect(wrapper.vm.formValue.severity).toBe('low')
  })

  it('patchArchitectureOptionsRef and rebootBehaviourOptionsRef are initialized', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.patchArchitectureOptionsRef).toEqual([{ key: 'bit_64', text: '64-bit' }])
    expect(wrapper.vm.rebootBehaviourOptionsRef).toEqual([{ key: 'yes', text: 'Yes' }])
  })

  // --- Template coverage tests using mount with stubs ---

  const globalStubs = {
    FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
    FlotoForm: {
      template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
      props: ['key'],
      methods: { submit() { this.$emit('submit') } },
    },
    FlotoFormItem: { template: '<div class="form-item"><slot /></div>', props: ['id', 'label', 'rules', 'autoFocus', 'modelValue', 'type', 'rows', 'placeholder'] },
    FlotoDatePicker: { template: '<div class="date-picker" />', props: ['modelValue', 'maxDate', 'showTime'] },
    FlotoDropdownPicker: { template: '<div class="dropdown-picker" />', props: ['modelValue', 'asInput', 'placeholder', 'options'] },
    FlotoAttachment: true,
    PatchCategoryPicker: { template: '<div class="category-picker" />', props: ['modelValue', 'asInput'] },
    PatchSeverityPicker: { template: '<div class="severity-picker" />', props: ['modelValue', 'asInput'] },
    OsApplicationSelectionComponent: { template: '<div class="os-app-selection" />', props: ['modelValue', 'platformName', 'scrollable', 'allowProductTypeFilter', 'manualPatch'] },
    MRow: { template: '<div class="m-row"><slot /></div>', props: ['gutter'] },
    MCol: { template: '<div class="m-col"><slot /></div>', props: ['size'] },
    MDivider: { template: '<hr />' },
    MSwitch: { template: '<input type="checkbox" class="m-switch" />', props: ['modelValue', 'size'] },
  }

  const mountFull = (props = {}) => mount(ManualPatchForm, {
    props: { moduleName: 'patch', ...props },
    global: { stubs: globalStubs },
  })

  it('renders all form fields in mounted context', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.category-picker').exists()).toBe(true)
    expect(wrapper.find('.severity-picker').exists()).toBe(true)
    expect(wrapper.find('.date-picker').exists()).toBe(true)
    expect(wrapper.find('.os-app-selection').exists()).toBe(true)
  })

  it('renders dropdown pickers for architecture and reboot behaviour', () => {
    const wrapper = mountFull()
    const dropdowns = wrapper.findAll('.dropdown-picker')
    expect(dropdowns.length).toBeGreaterThanOrEqual(2)
  })

  it('renders MSwitch for patchUnInstallationSupported', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.m-switch').exists()).toBe(true)
  })

  it('renders MDivider', () => {
    const wrapper = mountFull()
    expect(wrapper.find('hr').exists()).toBe(true)
  })

  it('renders empty span in submit slot', () => {
    const wrapper = mountFull()
    // The submit slot renders <span /> which becomes an empty span
    const spans = wrapper.findAll('span')
    expect(spans.length).toBeGreaterThanOrEqual(1)
  })
})
