import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn() } }))

import ArchiveAction from '../../../components/action-menu-items/archive.vue'

describe('archive.vue', () => {
  const mount = (props = {}) =>
    shallowMount(ArchiveAction, { props: { moduleName: 'request', ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "trigger" on click', async () => {
    const wrapper = mount()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls handleArchiveRequests when provided', () => {
    const mockArchive = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleArchiveRequests: mockArchive })
    wrapper.vm.handleConfirmAction()
    expect(mockArchive).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('registers bus event when bindShortcut is true', async () => {
    const emitter = await import('@/utils/emitter')
    mount({ bindShortcut: true })
    expect(emitter.default.on).toHaveBeenCalledWith('archive', expect.any(Function))
  })
})
