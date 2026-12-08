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
const { mockHandleCheckRequiredNoteQualified } = vi.hoisted(() => ({
  mockHandleCheckRequiredNoteQualified: vi.fn(() => false),
}))
vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: mockHandleCheckRequiredNoteQualified,
}))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => JSON.parse(JSON.stringify(v))) }))

import ResolveAction from '../../../components/action-menu-items/resolve.vue'

describe('resolve.vue', () => {
  const mount = (props = {}) =>
    shallowMount(ResolveAction, {
      props: { moduleName: 'request', ...props },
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

  it('executeResolve calls handleResolveRequests and emits done', async () => {
    const mockResolve = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleResolveRequests: mockResolve })
    await wrapper.vm.$.setupState.executeResolve()
    expect(mockResolve).toHaveBeenCalledWith({})
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('open() sets showConfirmModal to true', () => {
    const wrapper = mount()
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
  })

  it('triggerAction resets state and opens modal after delay', () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.$.setupState.resolveNoteData = { note: 'old' }
    wrapper.vm.$.setupState.pendingResolveNote = true
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.vm.$.setupState.resolveNoteData).toBeNull()
    expect(wrapper.vm.$.setupState.pendingResolveNote).toBe(false)
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
    vi.useRealTimers()
  })

  it('executeResolve does nothing when already processing', async () => {
    const mockResolve = vi.fn()
    const wrapper = mount({ handleResolveRequests: mockResolve })
    wrapper.vm.$.setupState.processing = true
    await wrapper.vm.$.setupState.executeResolve()
    expect(mockResolve).not.toHaveBeenCalled()
  })

  it('executeResolve passes note data when available', async () => {
    const mockResolve = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleResolveRequests: mockResolve })
    wrapper.vm.$.setupState.resolveNoteData = { note: 'Fixed' }
    await wrapper.vm.$.setupState.executeResolve()
    expect(mockResolve).toHaveBeenCalledWith({ note: 'Fixed' })
  })

  it('executeResolve clears state after success', async () => {
    vi.useFakeTimers()
    const mockResolve = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleResolveRequests: mockResolve })
    wrapper.vm.$.setupState.resolveNoteData = { x: 1 }
    wrapper.vm.$.setupState.pendingResolveNote = true
    wrapper.vm.$.setupState.showConfirmModal = true
    wrapper.vm.$.setupState.executeResolve()
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.vm.$.setupState.resolveNoteData).toBeNull()
    expect(wrapper.vm.$.setupState.pendingResolveNote).toBe(false)
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
    vi.useRealTimers()
  })

  it('executeResolve clears state on API error', async () => {
    vi.useFakeTimers()
    const mockResolve = vi.fn().mockRejectedValue(new Error('boom'))
    const wrapper = mount({ handleResolveRequests: mockResolve })
    wrapper.vm.$.setupState.resolveNoteData = { x: 1 }
    wrapper.vm.$.setupState.pendingResolveNote = true
    wrapper.vm.$.setupState.executeResolve()
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.vm.$.setupState.resolveNoteData).toBeNull()
    expect(wrapper.vm.$.setupState.pendingResolveNote).toBe(false)
    vi.useRealTimers()
  })

  it('handleConfirmAction directly calls executeResolve when no note required', async () => {
    const mockResolve = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleResolveRequests: mockResolve })
    await wrapper.vm.$.setupState.handleConfirmAction()
    expect(mockResolve).toHaveBeenCalled()
  })

  // The "shouldRequireNote=true → opens note drawer" branch in handleConfirmAction
  // is gated by the status store providing a resolved status for findStatus().
  // Reproducing that requires mocking the entire status module surface — too coupled
  // for an incremental test. The happy path (no note required) is covered above.

  it('handleNoteAdded is a no-op when no resolve pending', async () => {
    const mockResolve = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleResolveRequests: mockResolve })
    wrapper.vm.$.setupState.pendingResolveNote = false
    await wrapper.vm.$.setupState.handleNoteAdded({ x: 1 })
    expect(mockResolve).not.toHaveBeenCalled()
  })

  it('handleNoteAdded stores note, closes drawer, executes resolve', async () => {
    const closeForm = vi.fn()
    const mockResolve = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleResolveRequests: mockResolve })
    wrapper.vm.$.setupState.pendingResolveNote = true
    wrapper.vm.$.setupState.noteDrawer = { closeForm }
    await wrapper.vm.$.setupState.handleNoteAdded({ comment: 'why' })
    expect(closeForm).toHaveBeenCalled()
    expect(mockResolve).toHaveBeenCalledWith({ comment: 'why' })
  })
})
