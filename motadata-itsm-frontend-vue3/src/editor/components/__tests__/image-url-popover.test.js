import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const mockBuildImageUrlFromRefFileName = vi.hoisted(() => vi.fn((name) => '/api/files/' + name))
const mockUsePreferenceComputed = vi.hoisted(() =>
  vi.fn(() => ({
    fileExtensionsNames: ref(null),
    fileExtensionMode: ref(null),
  }))
)

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: mockUsePreferenceComputed,
}))

vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: mockBuildImageUrlFromRefFileName,
}))

import ImageUrlPopover from '../image-url-popover.vue'

describe('image-url-popover.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUsePreferenceComputed.mockReturnValue({
      fileExtensionsNames: ref(null),
      fileExtensionMode: ref(null),
    })
  })

  function mountComponent(props = {}) {
    return mount(ImageUrlPopover, {
      props: {
        open: false,
        position: { x: 0, y: 0 },
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen getter returns props.open', () => {
    const wrapper = mountComponent({ open: true })
    const { isOpen } = wrapper.vm.$.setupState
    expect(isOpen).toBe(true)
  })

  it('isOpen setter emits update:open', async () => {
    const wrapper = mountComponent({ open: false })
    const setup = wrapper.vm.$.setupState
    setup.isOpen = true
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([true])
  })

  it('handlePopoverShow resets image to []', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    // In <script setup>, refs are auto-unwrapped in setupState — assign directly
    setup.image = [{ refFileName: 'test.png' }]
    setup.handlePopoverShow()
    expect(setup.image).toEqual([])
  })

  it('handleFormSubmit emits insert with built URL when image[0].refFileName exists', () => {
    const wrapper = mountComponent({ open: true })
    const setup = wrapper.vm.$.setupState
    setup.image = [{ refFileName: 'photo.png' }]
    setup.handleFormSubmit()
    expect(mockBuildImageUrlFromRefFileName).toHaveBeenCalledWith('photo.png')
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('insert')[0]).toEqual(['/api/files/photo.png'])
  })

  it('handleFormSubmit does nothing when image is empty', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    setup.image = []
    setup.handleFormSubmit()
    expect(mockBuildImageUrlFromRefFileName).not.toHaveBeenCalled()
    expect(wrapper.emitted('insert')).toBeFalsy()
  })

  it('handleFormSubmit does nothing when image[0] has no refFileName', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    setup.image = [{ name: 'photo.png' }]
    setup.handleFormSubmit()
    expect(mockBuildImageUrlFromRefFileName).not.toHaveBeenCalled()
    expect(wrapper.emitted('insert')).toBeFalsy()
  })

  it('close emits update:open false and resets image', () => {
    const wrapper = mountComponent({ open: true })
    const setup = wrapper.vm.$.setupState
    setup.image = [{ refFileName: 'photo.png' }]
    setup.close()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const lastEmit = wrapper.emitted('update:open').at(-1)
    expect(lastEmit).toEqual([false])
    expect(setup.image).toEqual([])
  })

  it('imageAllowedExtensions returns props.allowedExtensions when mode is null', () => {
    const wrapper = mountComponent({ allowedExtensions: ['png', 'jpg'] })
    const setup = wrapper.vm.$.setupState
    // computed refs are also auto-unwrapped in setupState
    expect(setup.imageAllowedExtensions).toEqual(['png', 'jpg'])
  })

  it('imageAllowedExtensions filters to allowed extensions when mode is allow', () => {
    mockUsePreferenceComputed.mockReturnValue({
      fileExtensionsNames: ref(['png', 'gif']),
      fileExtensionMode: ref('allow'),
    })
    const wrapper = mountComponent({ allowedExtensions: ['png', 'jpg', 'jpeg'] })
    const setup = wrapper.vm.$.setupState
    // only 'png' is in both allowedExtensions and preferenceFileExtensions
    expect(setup.imageAllowedExtensions).toEqual(['png'])
  })

  it('imageAllowedExtensions filters out blocked extensions when mode is block', () => {
    mockUsePreferenceComputed.mockReturnValue({
      fileExtensionsNames: ref(['png']),
      fileExtensionMode: ref('block'),
    })
    const wrapper = mountComponent({ allowedExtensions: ['png', 'jpg', 'jpeg'] })
    const setup = wrapper.vm.$.setupState
    // 'png' is blocked, so only 'jpg' and 'jpeg' remain
    expect(setup.imageAllowedExtensions).toEqual(['jpg', 'jpeg'])
  })

  it('imageAllowedExtensions handles comma-string fileExtensionsNames', () => {
    mockUsePreferenceComputed.mockReturnValue({
      fileExtensionsNames: ref('png, JPG'),
      fileExtensionMode: ref('allow'),
    })
    const wrapper = mountComponent({ allowedExtensions: ['png', 'jpg', 'jpeg'] })
    const setup = wrapper.vm.$.setupState
    // comma-string is split and lowercased: ['png', 'jpg']
    expect(setup.imageAllowedExtensions).toEqual(['png', 'jpg'])
  })
})
