import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ImagePreviewModal from '../image-preview-modal.vue'

describe('image-preview-modal.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.style.overflow = ''
  })

  function mountComponent(props = {}) {
    return mount(ImagePreviewModal, {
      props: { open: false, imageSrc: '', ...props },
      attachTo: document.body,
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('handleClose emits update:open false', () => {
    const wrapper = mountComponent({ open: true })
    const { handleClose } = wrapper.vm.$.setupState
    handleClose()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([false])
  })

  it('handleOverlayClick emits update:open false', () => {
    const wrapper = mountComponent({ open: true })
    const { handleOverlayClick } = wrapper.vm.$.setupState
    handleOverlayClick()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([false])
  })

  it('handleKeydown emits update:open false on Escape key', () => {
    const wrapper = mountComponent({ open: true })
    const { handleKeydown } = wrapper.vm.$.setupState
    handleKeydown({ key: 'Escape' })
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([false])
  })

  it('handleKeydown does nothing for non-Escape key', () => {
    const wrapper = mountComponent({ open: true })
    const { handleKeydown } = wrapper.vm.$.setupState
    handleKeydown({ key: 'Enter' })
    expect(wrapper.emitted('update:open')).toBeFalsy()
  })

  it('handleOpenInNewTab calls window.open with imageSrc', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const wrapper = mountComponent({ imageSrc: 'https://example.com/image.png' })
    const { handleOpenInNewTab } = wrapper.vm.$.setupState
    handleOpenInNewTab()
    expect(openSpy).toHaveBeenCalledWith(
      'https://example.com/image.png',
      '_blank',
      'noopener,noreferrer'
    )
    openSpy.mockRestore()
  })

  it('handleOpenInNewTab does nothing when imageSrc is empty', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const wrapper = mountComponent({ imageSrc: '' })
    const { handleOpenInNewTab } = wrapper.vm.$.setupState
    handleOpenInNewTab()
    expect(openSpy).not.toHaveBeenCalled()
    openSpy.mockRestore()
  })

  it('watch(open) sets document.body.style.overflow to hidden when open becomes true', async () => {
    const wrapper = mountComponent({ open: false })
    await wrapper.setProps({ open: true })
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('watch(open) clears overflow when open becomes false', async () => {
    const wrapper = mountComponent({ open: true })
    expect(document.body.style.overflow).toBe('hidden')
    await wrapper.setProps({ open: false })
    expect(document.body.style.overflow).toBe('')
  })
})
