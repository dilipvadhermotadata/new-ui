import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  sendFeedbackApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SendFeedback from '../send-feedback.vue'
import { sendFeedbackApi } from '@/modules/ticket/ticket-api'

describe('SendFeedback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink trigger', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    expect(wrapper.html()).toContain('stub-FlotoAnchorLink')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('shows ask_for_feedback text', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    expect(wrapper.text()).toContain('ask_for_feedback')
  })

  it('showModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('triggerAction opens modal via requestAnimationFrame', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    wrapper.vm.$.setupState.triggerAction()
    // requestAnimationFrame fires on next frame
    vi.runAllTimers()
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('sendFeedback calls sendFeedbackApi with resourceId', async () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    await wrapper.vm.$.setupState.sendFeedback()
    expect(sendFeedbackApi).toHaveBeenCalledWith(42)
  })

  it('sendFeedback emits done on success', async () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    await wrapper.vm.$.setupState.sendFeedback()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('sendFeedback closes modal after success', async () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    await state.sendFeedback()
    expect(state.showModal).toBe(false)
  })

  it('sendFeedback resets processing to false after API call', async () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    await wrapper.vm.$.setupState.sendFeedback()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('sendFeedback handles API error gracefully', async () => {
    sendFeedbackApi.mockRejectedValueOnce(new Error('Network error'))
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    await wrapper.vm.$.setupState.sendFeedback()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('handleCancel emits cancel', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    wrapper.vm.$.setupState.handleCancel()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('handleHide emits hide', () => {
    const wrapper = shallowMountWithPlugins(SendFeedback, {
      props: { resourceId: 42 },
    })
    wrapper.vm.$.setupState.handleHide()
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })
})
