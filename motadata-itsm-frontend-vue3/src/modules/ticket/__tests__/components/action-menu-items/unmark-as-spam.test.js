import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import UnmarkAsSpamAction from '../../../components/action-menu-items/unmark-as-spam.vue'

describe('unmark-as-spam.vue', () => {
  const mount = (props = {}) =>
    shallowMount(UnmarkAsSpamAction, { props: { moduleName: 'request', ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "trigger" on click', async () => {
    const wrapper = mount()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls handleUnSpamRequests when provided', () => {
    const mockUnSpam = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleUnSpamRequests: mockUnSpam })
    wrapper.vm.handleConfirmAction()
    expect(mockUnSpam).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })
})
