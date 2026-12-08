import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => () => Promise.resolve(),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    software_licenseForm: ref({
      fields: [{ id: 'cf_text_1', name: 'Custom Text', type: 'text', isSystemField: false }],
    }),
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    SOFTWARE_LICENSE: 'software_license',
    ASSET_SOFTWARE: 'asset_software',
  },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchSoftwareAssetsSoftwareLicenseApi: vi.fn(() => Promise.resolve([])),
}))

vi.mock('@/modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypeApi: vi.fn(() => Promise.resolve({ name: 'Volume Users' })),
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/data-picker/software-license-type-picker.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/data-picker/product-picker.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'moduleName', 'formFields', 'avoidDefaultValue', 'withSubmit'],
    emits: ['update:modelValue'],
    render: () => null,
  },
}))
vi.mock('../asset-selection-component.vue', () => ({ default: { render: () => null } }))

import SoftwareLicenseForm from '../software-license-form.vue'

const STUBS = {
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoTagsPicker: { template: '<div />' },
  FlotoDatePicker: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MCheckbox: { template: '<div><slot /></div>' },
  MInputGroup: { template: '<div><slot /></div>' },
  MInputNumber: { template: '<div />' },
}

const buildFormData = () => ({
  id: undefined,
  displayName: 'License A',
  productId: 1,
  licenceTypeId: 0,
  isSuite: false,
  softwareAssetIds: [10, 20, 30],
  ignoreVersion: false,
  licenseKeys: [],
  purchaseCount: 0,
  purchaseDate: null,
  expiryDate: null,
  cost: 0,
  currencyId: null,
  version: '',
  description: '',
  fieldValueDetails: { cf_text_1: 'initial' },
})

describe('SoftwareLicenseForm — custom field input on Managed Software form (Bug 40130)', () => {
  let formData
  let resetForm

  beforeEach(() => {
    formData = buildFormData()
    resetForm = vi.fn()
  })

  const mountForm = () =>
    mount(SoftwareLicenseForm, {
      props: { formData, resetForm },
      global: { stubs: STUBS },
    })

  it('FormConsumer is bound directly to formData.fieldValueDetails via v-model', async () => {
    const wrapper = mountForm()
    await nextTick()

    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    expect(fc.exists()).toBe(true)
    expect(fc.props('modelValue')).toStrictEqual(formData.fieldValueDetails)
  })

  it('updates formData.fieldValueDetails when FormConsumer emits update:modelValue', async () => {
    const wrapper = mountForm()
    await nextTick()

    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('update:modelValue', { cf_text_1: 'updated value' })
    await nextTick()

    expect(formData.fieldValueDetails).toEqual({ cf_text_1: 'updated value' })
  })

  it('does NOT call resetForm when a custom field value changes', async () => {
    const wrapper = mountForm()
    await nextTick()

    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('update:modelValue', { cf_text_1: 'typing-1' })
    await nextTick()
    fc.vm.$emit('update:modelValue', { cf_text_1: 'typing-12' })
    await nextTick()
    fc.vm.$emit('update:modelValue', { cf_text_1: 'typing-123' })
    await nextTick()

    expect(resetForm).not.toHaveBeenCalled()
  })

  it('preserves softwareAssetIds array reference across custom field edits (prevents Managed Software reload)', async () => {
    const wrapper = mountForm()
    await nextTick()

    const originalSoftwareAssetIdsRef = formData.softwareAssetIds

    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('update:modelValue', { cf_text_1: 'a' })
    await nextTick()
    fc.vm.$emit('update:modelValue', { cf_text_1: 'ab' })
    await nextTick()
    fc.vm.$emit('update:modelValue', { cf_text_1: 'abc' })
    await nextTick()

    expect(formData.softwareAssetIds).toBe(originalSoftwareAssetIdsRef)
  })

  it('does NOT leak custom field keys onto formData root', async () => {
    const wrapper = mountForm()
    await nextTick()

    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('update:modelValue', { cf_text_1: 'leak-check' })
    await nextTick()

    expect(formData.cf_text_1).toBeUndefined()
    expect(Object.keys(formData)).not.toContain('cf_text_1')
  })

  it('preserves the formData object reference across custom field edits', async () => {
    const wrapper = mountForm()
    await nextTick()

    const originalFormDataRef = formData

    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('update:modelValue', { cf_text_1: 'x' })
    await nextTick()
    fc.vm.$emit('update:modelValue', { cf_text_1: 'xy' })
    await nextTick()

    expect(formData).toBe(originalFormDataRef)
  })

  it('syncs top-level custom value copies on edit so the new value is saved (Bug 47583)', async () => {
    const { transformSoftwareLicense, transformSoftwareLicenseForServer } =
      await vi.importActual('@/data/software-license')
    formData = transformSoftwareLicense({ id: 1, fieldValueDetails: { 12: 'old', 13: 'keep' } })
    const wrapper = mountForm()
    await nextTick()

    wrapper
      .findComponent({ name: 'FormConsumer' })
      .vm.$emit('update:modelValue', { 12: 'new', 13: 'keep', 14: 'added' })
    await nextTick()

    expect(formData[12]).toBe('new')
    expect(resetForm).not.toHaveBeenCalled()
    expect(transformSoftwareLicenseForServer(formData).fieldValueDetails).toEqual({
      12: 'new',
      13: 'keep',
      14: 'added',
    })
  })
})
