import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn() } }))
vi.mock('@assets/icons/custom/modal/spam.svg', () => ({ default: { template: '<svg />' } }))

import MarkAsSpamAction from '../../../components/action-menu-items/mark-as-spam.vue'

describe('mark-as-spam.vue', () => {
  const mount = (props = {}) =>
    shallowMount(MarkAsSpamAction, {
      props: { moduleName: 'request', ...props },
      global: { stubs: { SpamIcon: { template: '<svg />' } } },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "trigger" on click', async () => {
    const wrapper = mount()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls handleSpamRequests when provided', () => {
    const mockSpam = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleSpamRequests: mockSpam })
    wrapper.vm.handleConfirmAction()
    expect(mockSpam).toHaveBeenCalled()
  })
})
