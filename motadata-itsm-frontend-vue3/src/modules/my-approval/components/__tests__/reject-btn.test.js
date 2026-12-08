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
    props: ['createFn', 'noteIsOptional'],
    setup() {
      return { openForm: vi.fn(), closeForm: vi.fn() }
    },
  },
}))

import RejectBtn from '../../components/reject-btn.vue'

describe('RejectBtn', () => {
  const defaultProps = {
    item: { id: 1, approverId: 5, status: 'pending' },
    approvalSettings: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApproverApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) =>
    shallowMount(RejectBtn, { props: { ...defaultProps, ...props } })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes update and hide via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.update).toBe('function')
    expect(typeof wrapper.vm.hide).toBe('function')
  })

  it('update calls updateApproverApi directly when no note settings', async () => {
    const wrapper = mountComponent({
      approvalSettings: { noteRequiredToReject: false, allowAddNoteOnApprovingRejectingApproval: false },
    })
    await wrapper.vm.update({ id: 5, status: 'rejected' }, false)
    await flushPromises()
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'rejected' }, false)
  })

  it('update calls updateApproverApi directly when forceUpdate is true', async () => {
    const wrapper = mountComponent({
      approvalSettings: { noteRequiredToReject: true },
    })
    await wrapper.vm.update({ id: 5, status: 'rejected' }, true)
    await flushPromises()
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'rejected' }, false)
  })

  it('update emits refresh after successful rejection', async () => {
    const wrapper = mountComponent({ approvalSettings: {} })
    await wrapper.vm.update({ id: 5, status: 'rejected' }, false)
    await flushPromises()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('noteIsOptional is true when allowAddNote is true and noteRequiredToReject is false', () => {
    const wrapper = mountComponent({
      approvalSettings: {
        allowAddNoteOnApprovingRejectingApproval: true,
        noteRequiredToReject: false,
      },
    })
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    expect(noteRules.props('noteIsOptional')).toBe(true)
  })

  it('noteIsOptional is false when noteRequiredToReject is true', () => {
    const wrapper = mountComponent({
      approvalSettings: {
        allowAddNoteOnApprovingRejectingApproval: true,
        noteRequiredToReject: true,
      },
    })
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    expect(noteRules.props('noteIsOptional')).toBe(false)
  })
})
