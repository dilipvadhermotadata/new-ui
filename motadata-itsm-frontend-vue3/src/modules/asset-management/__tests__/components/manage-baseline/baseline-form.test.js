import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { computer: 'computer' },
}))
vi.mock(
  '@/modules/asset-management/components/manage-baseline/../../api/manage-baseline-api',
  () => ({
    getSupportedQualApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
  })
)

vi.mock('@/components/baseline-attribute-component/baseline-attribute-component.vue', () => ({
  default: {
    name: 'BaselineAttributeComponent',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock(
  '@/modules/asset-management/components/manage-baseline/baseline-auto-assignment.vue',
  () => ({
    default: {
      name: 'BaselineAutoAssignment',
      props: ['modelValue', 'validateForm'],
      emits: ['update:modelValue'],
      template: '<div />',
    },
  })
)
import { getSupportedQualApi } from '@/modules/asset-management/components/manage-baseline/../../api/manage-baseline-api'
import BaselineForm from '@/modules/asset-management/components/manage-baseline/baseline-form.vue'

describe('BaselineForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BaselineForm, {
      props: { defaultValue: { displayName: '', rules: [] }, processing: false, withSubmit: true },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes submit method', () => {
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('withSubmit=true uses internal baseline ref', () => {
    expect(wrapper.vm.formValue.displayName).toBe('')
  })

  it('withSubmit=false emits change on set', async () => {
    await wrapper.setProps({ withSubmit: false })
    wrapper.vm.formValue = { displayName: 'test' }
    expect(wrapper.emitted('change')).toBeDefined()
  })

  it('renders FlotoForm', () => {
    expect(wrapper.findComponent({ name: 'FlotoForm' }).exists()).toBe(true)
  })
})

describe('BaselineForm interactions', () => {
  const validate = vi.fn(() => Promise.resolve(true))
  const formSubmit = vi.fn()
  const FormStub = {
    name: 'FlotoForm',
    emits: ['submit'],
    methods: { validate, submit: formSubmit },
    template: '<form><slot /><slot name="submit" /></form>',
  }
  const mountForm = (props = {}) =>
    mount(BaselineForm, {
      props: { defaultValue: { displayName: 'B', rules: [] }, ...props },
      global: { plugins: [createPinia()], stubs: { FlotoForm: FormStub } },
    })
  const item = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('loads the supported qualifications on mount', async () => {
    const w = mountForm()
    await flushPromises()
    expect(getSupportedQualApi).toHaveBeenCalled()
    expect(w.vm.$.setupState.supportedQual).toEqual({ qualifications: [] })
    expect(Object.isFrozen(w.vm.$.setupState.supportedQual)).toBe(true)
  })

  it('writes fields into the internal baseline and submits it', () => {
    const w = mountForm()
    item(w, 'display-name-input').vm.$emit('update:modelValue', 'Name2')
    item(w, 'description-input').vm.$emit('update:modelValue', 'Desc')
    item(w, 'asse-type-id-picker').vm.$emit('update:modelValue', 4)
    w.findComponent({ name: 'FlotoAssetTypePicker' }).vm.$emit('update:modelValue', 5)
    item(w, 'rules-input').vm.$emit('update:modelValue', [1])
    w.findComponent({ name: 'BaselineAttributeComponent' }).vm.$emit('update:modelValue', [1, 2])
    w.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:model-value', [9])
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(w.emitted('submit')[0][0]).toMatchObject({
      displayName: 'Name2',
      description: 'Desc',
      assetTypeId: 5,
      rules: [1, 2],
      technicianIds: [9],
    })
  })

  it('shows the auto assignment heading only once an asset type is set', async () => {
    const w = mountForm()
    expect(w.text()).not.toContain('auto_assignment')
    item(w, 'asse-type-id-picker').vm.$emit('update:modelValue', 2)
    await w.vm.$nextTick()
    expect(w.text()).toContain('auto_assignment')
  })

  it('replaces the whole value when auto assignment updates it', async () => {
    const w = mountForm()
    w.findComponent({ name: 'BaselineAutoAssignment' }).vm.$emit('update:modelValue', {
      displayName: 'Z',
    })
    await w.vm.$nextTick()
    expect(w.vm.formValue).toEqual({ displayName: 'Z' })
  })

  it('emits change instead of mutating when withSubmit is false', () => {
    const w = mountForm({ withSubmit: false })
    w.findComponent({ name: 'BaselineAutoAssignment' }).vm.$emit('update:modelValue', { a: 1 })
    expect(w.emitted('change')[0][0]).toEqual({ a: 1 })
  })

  it('validateForm and submit delegate to the form', async () => {
    const w = mountForm()
    const result = await w.findComponent({ name: 'BaselineAutoAssignment' }).props('validateForm')()
    expect(result).toBe(true)
    expect(validate).toHaveBeenCalled()
    w.vm.submit()
    expect(formSubmit).toHaveBeenCalled()
  })
})
