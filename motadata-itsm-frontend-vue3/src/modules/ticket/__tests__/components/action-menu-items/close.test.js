import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
    getQualifiedFields: vi.fn(() => ({})),
  }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({}),
}))
vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => JSON.parse(JSON.stringify(v))) }))

import CloseAction from '../../../components/action-menu-items/close.vue'

describe('close.vue', () => {
  const mount = (props = {}) =>
    shallowMount(CloseAction, {
      props: { moduleName: 'request', selectedItemIds: [1], ...props },
      global: {
        stubs: {
          NoteRules: { template: '<div />', methods: { openForm: vi.fn(), closeForm: vi.fn() } },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('exposes open method', () => {
    const wrapper = mount()
    expect(typeof wrapper.vm.open).toBe('function')
  })

  it('executeClose calls handleCloseRequests and emits done', async () => {
    const mockClose = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleCloseRequests: mockClose })
    await wrapper.vm.executeClose()
    expect(mockClose).toHaveBeenCalledWith({})
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('executeClose does nothing when processing', async () => {
    const mockClose = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleCloseRequests: mockClose })
    wrapper.vm.processing = true
    await wrapper.vm.executeClose()
    expect(mockClose).not.toHaveBeenCalled()
  })
})
