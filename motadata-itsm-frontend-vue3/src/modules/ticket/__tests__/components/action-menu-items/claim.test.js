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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1, name: 'Test' } } }),
}))
vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => JSON.parse(JSON.stringify(v))) }))

import ClaimAction from '../../../components/action-menu-items/claim.vue'

describe('claim.vue', () => {
  const mount = (props = {}) =>
    shallowMount(ClaimAction, {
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

  it('executeClaim calls handleClaimRequests and emits done', async () => {
    const mockClaim = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleClaimRequests: mockClaim })
    await wrapper.vm.executeClaim()
    expect(mockClaim).toHaveBeenCalledWith({})
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('executeClaim does nothing when already processing', async () => {
    const mockClaim = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleClaimRequests: mockClaim })
    wrapper.vm.processing = true
    await wrapper.vm.executeClaim()
    expect(mockClaim).not.toHaveBeenCalled()
  })
})
