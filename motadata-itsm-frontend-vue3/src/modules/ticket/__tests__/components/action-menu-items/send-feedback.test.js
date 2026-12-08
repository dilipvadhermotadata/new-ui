import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockSendFeedbackApi = vi.fn().mockResolvedValue({})
vi.mock('../../../components/action-menu-items/../../ticket-api', () => ({
  sendFeedbackApi: (...args) => mockSendFeedbackApi(...args),
}))

import SendFeedbackAction from '../../../components/action-menu-items/send-feedback.vue'

describe('send-feedback.vue', () => {
  const mount = (props = {}) =>
    shallowMount(SendFeedbackAction, { props: { resourceId: 42, ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "trigger" on click', async () => {
    const wrapper = mount()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls sendFeedbackApi with resourceId on confirm', async () => {
    const wrapper = mount()
    await wrapper.vm.sendFeedback()
    expect(mockSendFeedbackApi).toHaveBeenCalledWith(42)
    expect(wrapper.emitted('done')).toHaveLength(1)
  })
})
