import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/state/status', () => ({
  useStatusMethods: () => ({ findStatus: vi.fn(() => ({ id: 99 })) }),
}))
vi.mock('@/utils/status', () => ({ stageConstants: {} }))
vi.mock('@/constants', () => ({ default: { CHANGE: 'change', RELEASE: 'release' } }))

import ConfirmCloseModal from '../../components/confirm-close-modal.vue'

describe('confirm-close-modal.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) =>
    shallowMount(ConfirmCloseModal, { props: { moduleName: 'request', ...props } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('renders FlotoConfirmModal with open=true', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoConfirmModal').exists()).toBe(true)
  })

  it('emits confirm with statusId', () => {
    const wrapper = mount()
    wrapper.vm.handleConfirm()
    expect(wrapper.emitted('confirm')[0]).toEqual([{ statusId: 99 }])
  })

  it('emits hide on cancel', () => {
    const wrapper = mount()
    wrapper.vm.handleHide()
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('accepts different moduleName values', () => {
    const wrapper = mount({ moduleName: 'change' })
    expect(wrapper.props('moduleName')).toBe('change')
  })
})
