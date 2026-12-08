import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@components/data-picker/qr-code-label-template-picker.vue', () => ({
  default: {
    name: 'QRCodeLabelTemplatePicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'searchable', 'mandatory', 'moduleName', 'allowClear'],
  },
}))

import GenerateQrcode from '../../components/action-menu-items/generate-qrcode.vue'

describe('GenerateQrcode', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(GenerateQrcode, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('GenerateQrcode')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('showModal is false initially', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing is false initially', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('formData is empty object initially', () => {
    expect(wrapper.vm.formData).toEqual({})
  })

  it('emits trigger on triggerAction', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('shows modal after timeout on triggerAction', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction returns early when no templateId', () => {
    wrapper.vm.formData = {}
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeFalsy()
  })

  it('emits done when templateId is set', () => {
    wrapper.vm.formData = { templateId: 42 }
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes modal when no handleGenerateQrcode provided and templateId set', () => {
    wrapper.vm.formData = { templateId: 42 }
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleGenerateQrcode with templateId when provided', async () => {
    const handleGenerateQrcode = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleGenerateQrcode })
    wrapper.vm.formData = { templateId: 77 }
    await wrapper.vm.handleConfirmAction()
    expect(handleGenerateQrcode).toHaveBeenCalledWith(77)
  })

  it('sets processing=true when handleGenerateQrcode is called', async () => {
    let resolvePromise
    const handleGenerateQrcode = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper = createWrapper({ handleGenerateQrcode })
    wrapper.vm.formData = { templateId: 77 }
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
