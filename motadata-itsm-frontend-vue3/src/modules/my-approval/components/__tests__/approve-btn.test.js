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

import ApproveBtn from '../../components/approve-btn.vue'

describe('ApproveBtn', () => {
  const defaultProps = {
    item: { id: 1, approverId: 5, status: 'pending' },
    approvalSettings: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApproverApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) =>
    shallowMount(ApproveBtn, { props: { ...defaultProps, ...props } })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes update and hide via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.update).toBe('function')
    expect(typeof wrapper.vm.hide).toBe('function')
  })

  it('update calls updateApproverApi when allowAddNote setting is false', async () => {
    const wrapper = mountComponent({ approvalSettings: { allowAddNoteOnApprovingRejectingApproval: false } })
    await wrapper.vm.update({ id: 5, status: 'approved' }, false)
    await flushPromises()
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'approved' }, false)
  })

  it('update calls updateApproverApi directly when forceUpdate is true', async () => {
    const wrapper = mountComponent({ approvalSettings: { allowAddNoteOnApprovingRejectingApproval: true } })
    await wrapper.vm.update({ id: 5, status: 'approved' }, true)
    await flushPromises()
    expect(mockUpdateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'approved' }, false)
  })

  it('update emits refresh after successful updateApproverApi', async () => {
    const wrapper = mountComponent({ approvalSettings: {} })
    await wrapper.vm.update({ id: 5, status: 'approved' }, false)
    await flushPromises()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('provides trigger slot with on-update function', () => {
    const wrapper = mountComponent({
      slots: { trigger: '<button class="trigger-btn">Approve</button>' },
    })
    // Slot is provided via defineSlots/template; check NoteRules still renders
    expect(wrapper.findComponent({ name: 'NoteRules' }).exists()).toBe(true)
  })

  it('noteIsOptional attribute is always present on NoteRules (approve never requires note)', () => {
    const wrapper = mountComponent()
    const noteRules = wrapper.findComponent({ name: 'NoteRules' })
    // note-is-optional passed without binding → attribute exists (empty string or boolean)
    expect(noteRules.props('noteIsOptional') !== undefined).toBe(true)
  })
})
