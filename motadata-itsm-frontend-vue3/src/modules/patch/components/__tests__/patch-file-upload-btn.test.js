import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockUploadApi = vi.fn().mockResolvedValue({})
vi.mock('../../patch-api', () => ({
  uploadPatchFileDetailsApi: (...args) => mockUploadApi(...args),
}))

import PatchFileUploadBtn from '../patch-file-upload-btn.vue'

describe('PatchFileUploadBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => shallowMount(PatchFileUploadBtn, {
    props: { resourceId: 1, ...props },
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('handleFormSubmit calls uploadPatchFileDetailsApi', async () => {
    const wrapper = mountComponent({ defaultFileData: [{ realName: 'old.msu', refFileName: 'ref1' }] })
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, expect.any(Array))
  })

  it('handleHide resets file and increments rendorCount', () => {
    const wrapper = mountComponent()
    wrapper.vm.file = [{ name: 'test' }]
    wrapper.vm.handleHide()
    expect(wrapper.vm.file).toEqual([])
    expect(wrapper.vm.rendorCount).toBe(2)
  })

  it('cancel closes popover', () => {
    const wrapper = mountComponent()
    wrapper.vm.isOpen = true
    wrapper.vm.cancel()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('handleFormSubmit merges file and defaultFileData and calls uploadPatchFileDetailsApi', async () => {
    const wrapper = mountComponent({ defaultFileData: [{ realName: 'old.msu', refFileName: 'ref1' }] })
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, [
      { realName: 'new.msu', refFileName: 'ref2' },
      { realName: 'old.msu', refFileName: 'ref1' },
    ])
  })

  it('handleFormSubmit emits refresh after successful upload', async () => {
    const wrapper = mountComponent()
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleFormSubmit calls cancel after nextTick on success', async () => {
    const wrapper = mountComponent()
    wrapper.vm.isOpen = true
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('handleFormSubmit works with undefined defaultFileData', async () => {
    const wrapper = mountComponent({ defaultFileData: undefined })
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, [
      { realName: 'new.msu', refFileName: 'ref2' },
    ])
  })

  it('renders MPopover component', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('stub')
  })

  it('handleFormSubmit with empty file and no defaultFileData sends empty array', async () => {
    const wrapper = mountComponent({ defaultFileData: undefined })
    wrapper.vm.file = []
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, [])
  })

  it('handleFormSubmit with multiple files merges them with defaultFileData', async () => {
    const wrapper = mountComponent({
      defaultFileData: [
        { realName: 'old1.msu', refFileName: 'ref1' },
        { realName: 'old2.msu', refFileName: 'ref2' },
      ],
    })
    wrapper.vm.file = [
      { realName: 'new1.msu', refFileName: 'ref3' },
      { realName: 'new2.msu', refFileName: 'ref4' },
    ]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, [
      { realName: 'new1.msu', refFileName: 'ref3' },
      { realName: 'new2.msu', refFileName: 'ref4' },
      { realName: 'old1.msu', refFileName: 'ref1' },
      { realName: 'old2.msu', refFileName: 'ref2' },
    ])
  })

  it('handleFormSubmit uses the resourceId prop', async () => {
    const wrapper = mountComponent({ resourceId: 42 })
    wrapper.vm.file = [{ realName: 'f.msu', refFileName: 'ref1' }]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(42, expect.any(Array))
  })

  it('handleHide can be called multiple times incrementing rendorCount', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleHide()
    expect(wrapper.vm.rendorCount).toBe(2)
    wrapper.vm.handleHide()
    expect(wrapper.vm.rendorCount).toBe(3)
    wrapper.vm.handleHide()
    expect(wrapper.vm.rendorCount).toBe(4)
  })

  it('initial state has isOpen false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('initial state has rendorCount 1', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.rendorCount).toBe(1)
  })

  it('initial state has empty file array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.file).toEqual([])
  })

  it('handleFormSubmit with empty defaultFileData array only sends file', async () => {
    const wrapper = mountComponent({ defaultFileData: [] })
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref1' }]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, [
      { realName: 'new.msu', refFileName: 'ref1' },
    ])
  })

  // --- Template coverage tests using mount with stubs ---

  const globalStubs = {
    MPopover: {
      template: '<div class="m-popover"><slot name="trigger" /><slot name="content" /></div>',
      props: ['open', 'trigger', 'destroyTooltipOnHide', 'placement', 'overlayStyle', 'overlayClassName'],
    },
    MButton: { template: '<button class="m-button" @click="$emit(\'click\')"><slot /></button>', props: ['variant', 'type', 'shadow'] },
    FlotoForm: {
      template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
      props: ['key'],
    },
    FlotoFormItem: { template: '<div class="form-item"><slot /></div>', props: ['label', 'rules', 'autoFocus', 'modelValue'] },
    FlotoAttachment: { template: '<div class="attachment" />', props: ['modelValue', 'uploadApi', 'ignorePreferenceValidation', 'allowedExtensions'] },
  }

  const mountFull = (props = {}) => mount(PatchFileUploadBtn, {
    props: { resourceId: 1, ...props },
    global: { stubs: globalStubs },
  })

  it('renders upload_file button text in trigger slot', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.m-popover').exists()).toBe(true)
    expect(wrapper.text()).toContain('upload_file')
  })

  it('renders form content inside popover content slot', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.form-item').exists()).toBe(true)
  })

  it('renders upload and cancel buttons in form submit slot', () => {
    const wrapper = mountFull()
    const buttons = wrapper.findAll('.m-button')
    // trigger button + upload button + cancel button = 3
    expect(buttons.length).toBeGreaterThanOrEqual(3)
    expect(wrapper.text()).toContain('upload')
    expect(wrapper.text()).toContain('cancel')
  })

  it('renders h6 with upload_file text', () => {
    const wrapper = mountFull()
    const h6 = wrapper.find('h6')
    expect(h6.exists()).toBe(true)
    expect(h6.text()).toContain('upload_file')
  })

  it('isOpen toggles via cancel method in mounted context', () => {
    const wrapper = mountFull()
    wrapper.vm.isOpen = true
    expect(wrapper.vm.isOpen).toBe(true)
    wrapper.vm.cancel()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('handleFormSubmit with no defaultFileData prop (default undefined) uses empty fallback', async () => {
    const wrapper = mountFull() // defaultFileData not passed, defaults to undefined
    wrapper.vm.file = [{ realName: 'test.msu', refFileName: 'ref1' }]
    await wrapper.vm.handleFormSubmit()
    expect(mockUploadApi).toHaveBeenCalledWith(1, [
      { realName: 'test.msu', refFileName: 'ref1' },
    ])
  })

  it('handleFormSubmit calls cancel after nextTick in mounted context', async () => {
    const wrapper = mountFull()
    wrapper.vm.isOpen = true
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('handleFormSubmit emits refresh in mounted context', async () => {
    const wrapper = mountFull()
    wrapper.vm.file = [{ realName: 'new.msu', refFileName: 'ref2' }]
    await wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })
})
