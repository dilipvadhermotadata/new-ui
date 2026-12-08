import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import GenerateQrcode from '../generate-qrcode.vue'

const mountQr = () =>
  shallowMount(GenerateQrcode, {
    props: { moduleName: 'asset_hardware', handleGenerateQrcode: vi.fn().mockResolvedValue({}) },
  })

describe('Asset GenerateQrcode action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the dialog stays mounted, so the previous template leaked into the next print
  it('clears the selected template when the dialog is reopened', () => {
    const wrapper = mountQr()
    const state = wrapper.vm.$.setupState

    state.triggerAction()
    vi.advanceTimersByTime(400)
    state.formData.templateId = 9
    state.showModal = false

    state.triggerAction()
    vi.advanceTimersByTime(400)

    expect(state.formData).toEqual({})
    expect(state.showModal).toBe(true)
  })

  it('emits trigger and waits 400ms before opening', () => {
    const wrapper = mountQr()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })
})
