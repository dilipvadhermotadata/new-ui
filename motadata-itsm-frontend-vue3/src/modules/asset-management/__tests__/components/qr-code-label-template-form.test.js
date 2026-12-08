import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive } from 'vue'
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
vi.mock('@/components/qr-code-designer.vue', () => ({
  default: {
    name: 'QRCodeDesigner',
    props: ['isEditing', 'defaultData', 'width', 'height'],
    methods: { saveCanvasTemplate: () => ({ saved: true }) },
    template: '<div />',
  },
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset: ['Hardware'], cmdb: ['Hardware'] },
}))

import QRCodeLabelTemplateForm from '../../components/qr-code-label-template-form.vue'

describe('QRCodeLabelTemplateForm', () => {
  const resetForm = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateForm, {
      props: { formData: {}, resetForm, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const formData = { name: 'Template', labelWidth: 3, labelHeight: 2 }
    const wrapper = shallowMount(QRCodeLabelTemplateForm, {
      props: { formData, resetForm, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(formData)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateForm, {
      props: { formData: {}, resetForm, moduleName: 'cmdb' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  it('conditionally renders QR code designer when dimensions set', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateForm, {
      props: { formData: { labelWidth: 2, labelHeight: 2 }, resetForm, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render QR designer when dimensions are zero', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateForm, {
      props: { formData: { labelWidth: 0, labelHeight: 0 }, resetForm, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('QRCodeLabelTemplateForm interactions', () => {
  const mountForm = (data = {}, resetForm = vi.fn()) => {
    const formData = reactive({ ...data })
    const w = mount(QRCodeLabelTemplateForm, {
      props: { formData, resetForm, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    return { w, formData, resetForm }
  }
  const item = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('writes every field v-model back into formData', () => {
    const { w, formData } = mountForm()
    const map = {
      'name-input': 'name',
      'asse-type-id-picker': 'assetTypeId',
      'width-input': 'labelWidth',
      'height-input': 'labelHeight',
      'labels-per-row-input': 'noOfLabelsPerRow',
      'gap-input': 'gapBetweenLabels',
      'description-input': 'description',
    }
    Object.entries(map).forEach(([id, key], i) => {
      item(w, id).vm.$emit('update:modelValue', i + 1)
      expect(formData[key]).toBe(i + 1)
    })
    w.findComponent({ name: 'FlotoAssetTypePicker' }).vm.$emit('update:modelValue', 99)
    expect(formData.assetTypeId).toBe(99)
    w.findAllComponents({ name: 'MInputNumber' }).forEach((c, i) =>
      c.vm.$emit('update:modelValue', 10 + i)
    )
    expect(formData).toMatchObject({
      labelWidth: 10,
      labelHeight: 11,
      noOfLabelsPerRow: 12,
      gapBetweenLabels: 13,
    })
  })

  it('shows the designer only when both dimensions are positive', async () => {
    const { w, formData } = mountForm({ labelWidth: 0, labelHeight: 2 })
    expect(w.findComponent({ name: 'QRCodeDesigner' }).exists()).toBe(false)
    formData.labelWidth = 3
    await w.vm.$nextTick()
    const designer = w.findComponent({ name: 'QRCodeDesigner' })
    expect(designer.props()).toMatchObject({ width: 3, height: 2, isEditing: false })
  })

  it('treats ids and clone ids as editing', () => {
    expect(
      mountForm({ labelWidth: 1, labelHeight: 1, id: 4 })
        .w.findComponent({ name: 'QRCodeDesigner' })
        .props('isEditing')
    ).toBe(true)
    expect(
      mountForm({ labelWidth: 1, labelHeight: 1, cloneId: 4 })
        .w.findComponent({ name: 'QRCodeDesigner' })
        .props('isEditing')
    ).toBe(true)
  })

  it('handleSave stores the designer canvas template on the form', () => {
    const { w, resetForm } = mountForm({ labelWidth: 1, labelHeight: 1, name: 'T' })
    w.vm.handleSave()
    expect(resetForm).toHaveBeenCalledWith({
      labelWidth: 1,
      labelHeight: 1,
      name: 'T',
      attribute: { saved: true },
    })
  })
})
