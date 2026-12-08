import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

const mockUpdateApproverApi = vi.fn()
vi.mock('@components/approval/approval-api', () => ({
  updateApproverApi: (...args) => mockUpdateApproverApi(...args),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div class="note-rules"><slot name="header" /><slot name="actions" :hide="() => {}" :submit="() => {}" :processing="false" /></div>',
    props: ['createFn'],
    setup() {
      return { openForm: vi.fn(), closeForm: vi.fn() }
    },
  },
}))

import ReferBackBtn from '../../components/refer-back-btn.vue'

describe('ReferBackBtn', () => {
  const defaultProps = {
    item: { id: 1, approverId: 5, status: 'pending' },
    approvalSettings: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApproverApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) =>
    shallowMount(ReferBackBtn, { props: { ...defaultProps, ...props } })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes update and hide via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.update).toBe('function')
    expect(typeof wrapper.vm.hide).toBe('function')
  })

  it('update calls updateApproverApi directly when forceUpdate is true', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.update({ id: 5, status: 'referred_back' }, true)
    await flushPromises()
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'referred_back' }, false)
  })

  it('update emits refresh after updateApproverApi when forceUpdate is true', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.update({ id: 5, status: 'referred_back' }, true)
    await flushPromises()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('NoteRules is always rendered (note is mandatory for refer_back)', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'NoteRules' }).exists()).toBe(true)
  })

  it('NoteRules receives handleNoteAdded as createFn', () => {
    const wrapper = mountComponent()
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    // createFn is bound to handleNoteAdded — verify it is a function
    expect(typeof noteRules.props('createFn')).toBe('function')
  })
})
