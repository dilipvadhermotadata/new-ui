import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import DeleteAction from '../../../components/action-menu-items/delete.vue'

describe('delete.vue', () => {
  const mount = (props = {}) =>
    shallowMount(DeleteAction, { props: { moduleName: 'request', ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "trigger" on click', async () => {
    const wrapper = mount()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls handleDeleteItems when provided and confirmed', async () => {
    const mockDelete = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleDeleteItems: mockDelete })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(mockDelete).toHaveBeenCalled()
  })

  it('does not call handleDeleteItems when not provided', () => {
    const wrapper = mount()
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })
})
