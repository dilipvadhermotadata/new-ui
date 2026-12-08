import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import RestoreAction from '../../../components/action-menu-items/restore.vue'

describe('restore.vue', () => {
  const mount = (props = {}) =>
    shallowMount(RestoreAction, { props: { moduleName: 'request', ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "trigger" on click', async () => {
    const wrapper = mount()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls handleRestoreItems when provided', () => {
    const mockRestore = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleRestoreItems: mockRestore })
    wrapper.vm.handleConfirmAction()
    expect(mockRestore).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })
})
