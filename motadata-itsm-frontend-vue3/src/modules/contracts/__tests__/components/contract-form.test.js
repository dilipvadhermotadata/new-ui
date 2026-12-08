import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: false,
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: [],
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    contractForm: { value: { fields: [] } },
  }),
}))

const mockInitFormStores = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => mockInitFormStores,
}))

vi.mock('@constants', () => ({
  default: { CONTRACT: 'contract' },
}))

vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: {
    name: 'CurrencyPicker',
    template: '<div class="currency-picker-stub" />',
    props: ['modelValue', 'allowClear'],
  },
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template: '<div class="form-consumer-stub" />',
    props: ['modelValue', 'formFields', 'avoidDefaultValue', 'withSubmit'],
  },
}))

vi.mock('@components/data-picker/contract-type-picker.vue', () => ({
  default: {
    name: 'ContractTypePicker',
    template: '<div class="contract-type-picker-stub" />',
    props: ['modelValue', 'mandatory', 'allowClear', 'asInput'],
  },
}))

vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: {
    name: 'VendorPicker',
    template: '<div class="vendor-picker-stub" />',
    props: ['modelValue', 'allowClear', 'asInput'],
  },
}))

vi.mock('@components/item-creation-forms/vendor-drawer.vue', () => ({
  default: {
    name: 'VendorDrawer',
    template: '<div class="vendor-drawer-stub" />',
  },
}))

vi.mock('@components/data-picker/contract-picker.vue', () => ({
  default: {
    name: 'ContractPicker',
    template: '<div class="contract-picker-stub" />',
    props: ['modelValue', 'asInput'],
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    template: '<div class="floto-rich-editor-stub" />',
    props: ['modelValue', 'placeholder', 'affixToolbar'],
  },
}))

import ContractForm from '../../components/contract-form.vue'

describe('ContractForm', () => {
  const defaultProps = {
    withSubmit: true,
    defaultValue: {},
    value: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(ContractForm, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initFormStores on mount with CONTRACT constant', () => {
    mountComponent()
    expect(mockInitFormStores).toHaveBeenCalledWith('contract')
  })

  describe('VendorPicker refresh key (TFS-46134)', () => {
    it('re-mounts VendorPicker when vendorRenderCount increments, e.g. after an inline vendor create', async () => {
      const wrapper = mountComponent()
      const before = wrapper.findComponent({ name: 'VendorPicker' }).element

      wrapper.vm.vendorRenderCount++
      await wrapper.vm.$nextTick()

      const after = wrapper.findComponent({ name: 'VendorPicker' }).element
      expect(after).not.toBe(before)
    })

    it('still re-mounts VendorPicker when formData.parentId changes (unrelated to the vendorRenderCount fix)', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, defaultValue: { parentId: 1 } },
      })
      const before = wrapper.findComponent({ name: 'VendorPicker' }).element

      wrapper.vm.formData.parentId = 2
      await wrapper.vm.$nextTick()

      const after = wrapper.findComponent({ name: 'VendorPicker' }).element
      expect(after).not.toBe(before)
    })
  })

  // formData computed with withSubmit=true
  it('formData returns internal contract ref when withSubmit is true', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: true,
        defaultValue: { displayName: 'Test' },
      },
    })
    expect(wrapper.vm.formData.displayName).toBe('Test')
  })

  // formData computed with withSubmit=false
  it('formData returns props.value when withSubmit is false', () => {
    const valueObj = { displayName: 'External Value' }
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: false,
        value: valueObj,
      },
    })
    expect(wrapper.vm.formData.displayName).toBe('External Value')
  })

  it('formData setter emits change when withSubmit is false', async () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: false,
        value: { displayName: 'Old' },
      },
    })
    wrapper.vm.formData = { displayName: 'New' }
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toEqual({ displayName: 'New' })
  })

  it('formData setter updates internal ref when withSubmit is true', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: true,
        defaultValue: { displayName: 'Old' },
      },
    })
    wrapper.vm.formData = { displayName: 'Updated' }
    expect(wrapper.vm.formData.displayName).toBe('Updated')
  })

  // handleFormSubmitted
  it('handleFormSubmitted emits submit with formData', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: true,
        defaultValue: { displayName: 'Submit Me', contractTypeId: 1 },
      },
    })
    wrapper.vm.handleFormSubmitted()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0][0]).toEqual(
      expect.objectContaining({ displayName: 'Submit Me', contractTypeId: 1 })
    )
  })

  // submit exposed
  it('exposes submit method', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  // handelParentSelctionChange updates vendorId
  it('handelParentSelctionChange sets vendorId from selected', async () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: true,
        defaultValue: { vendorId: 0 },
      },
    })
    wrapper.vm.handelParentSelctionChange({ vendorId: 42 })
    // wait for nextTick used inside the function
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.vendorId).toBe(42)
  })

  // merge defaultValue and value
  it('initializes contract from merged defaultValue and value', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        withSubmit: true,
        defaultValue: { displayName: 'Default', contractTypeId: 1 },
        value: { displayName: 'Overridden' },
      },
    })
    expect(wrapper.vm.formData.displayName).toBe('Overridden')
    expect(wrapper.vm.formData.contractTypeId).toBe(1)
  })
})
