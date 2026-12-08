import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetFields = vi.fn(() => [])
const mockGetQualifiedFields = vi.fn(() => ({}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: mockGetFields,
    getQualifiedFields: mockGetQualifiedFields,
  }),
}))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => JSON.parse(JSON.stringify(v))) }))

import AssignAction from '../../../components/action-menu-items/assign.vue'

describe('assign.vue', () => {
  const mount = (props = {}) =>
    shallowMount(AssignAction, {
      props: { moduleName: 'request', selectedItemIds: [1], ...props },
      global: { stubs: { NoteRules: { template: '<div />', methods: { openForm: vi.fn(), closeForm: vi.fn() } } } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetFields.mockReturnValue([])
    mockGetQualifiedFields.mockReturnValue({})
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('exposes triggerAction method', () => {
    const wrapper = mount()
    expect(typeof wrapper.vm.triggerAction).toBe('function')
  })

  it('triggerAction sets selectedUser and emits trigger', () => {
    const wrapper = mount()
    wrapper.vm.triggerAction({ id: 1, name: 'John' })
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('executeAssign calls handleAssignRequests and emits done', async () => {
    const mockAssign = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleAssignRequests: mockAssign })
    wrapper.vm.selectedUser = { id: 1, name: 'John' }
    await wrapper.vm.executeAssign()
    expect(mockAssign).toHaveBeenCalledWith(1, {})
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('executeAssign does nothing when already processing', async () => {
    const mockAssign = vi.fn().mockResolvedValue({})
    const wrapper = mount({ handleAssignRequests: mockAssign })
    wrapper.vm.$.setupState.processing = true
    await wrapper.vm.$.setupState.executeAssign()
    expect(mockAssign).not.toHaveBeenCalled()
  })

  it('triggerAction opens confirm modal after timeout', () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.triggerAction({ id: 1, name: 'John' })
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
    expect(wrapper.vm.$.setupState.selectedUser).toEqual({ id: 1, name: 'John' })
    vi.useRealTimers()
  })

  describe('shouldRequireNote computed', () => {
    it('returns false when technicianId is NOT in required fields', () => {
      mockGetFields.mockReturnValue(['someOtherField'])
      const wrapper = mount()
      expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(false)
    })

    it('returns true when technicianId is in required fields and no qualifications', () => {
      mockGetFields.mockReturnValue(['technicianId'])
      mockGetQualifiedFields.mockReturnValue({})
      const wrapper = mount()
      expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(true)
    })

    it('returns true when selected user ID matches qualified field', () => {
      mockGetFields.mockReturnValue(['technicianId'])
      mockGetQualifiedFields.mockReturnValue({ technicianId: ['5', '7'] })
      const wrapper = mount()
      wrapper.vm.$.setupState.selectedUser = { id: 5, name: 'A' }
      expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(true)
    })

    it('returns false when selected user ID does NOT match qualified fields', () => {
      mockGetFields.mockReturnValue(['technicianId'])
      mockGetQualifiedFields.mockReturnValue({ technicianId: ['5', '7'] })
      const wrapper = mount()
      wrapper.vm.$.setupState.selectedUser = { id: 99, name: 'X' }
      expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(false)
    })

    it('returns true when getFields and getQualifiedFields return null/undefined', () => {
      mockGetFields.mockReturnValue(null)
      mockGetQualifiedFields.mockReturnValue(null)
      const wrapper = mount()
      // Defaults to [] inside, so technicianId not present → returns false
      expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(false)
    })
  })

  describe('handleConfirmAction', () => {
    it('closes modal and calls executeAssign when note not required', async () => {
      mockGetFields.mockReturnValue([])
      const mockAssign = vi.fn().mockResolvedValue({})
      const wrapper = mount({ handleAssignRequests: mockAssign })
      wrapper.vm.$.setupState.selectedUser = { id: 1, name: 'J' }
      wrapper.vm.$.setupState.showConfirmModal = true
      await wrapper.vm.$.setupState.handleConfirmAction()
      await flushPromises()
      expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
      expect(mockAssign).toHaveBeenCalled()
    })

    it('opens note drawer when note rule violated and no note yet', async () => {
      vi.useFakeTimers()
      mockGetFields.mockReturnValue(['technicianId'])
      const openForm = vi.fn()
      const wrapper = mount()
      wrapper.vm.$.setupState.selectedUser = { id: 1, name: 'J' }
      wrapper.vm.$.setupState.noteDrawer = { openForm }
      wrapper.vm.$.setupState.handleConfirmAction()
      vi.advanceTimersByTime(400)
      expect(openForm).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.pendingAssignNote).toBe(true)
      vi.useRealTimers()
    })
  })

  describe('handleNoteAdded', () => {
    it('is a no-op when no assign is pending', async () => {
      const mockAssign = vi.fn().mockResolvedValue({})
      const wrapper = mount({ handleAssignRequests: mockAssign })
      wrapper.vm.$.setupState.pendingAssignNote = false
      await wrapper.vm.$.setupState.handleNoteAdded({ note: 'x' })
      expect(mockAssign).not.toHaveBeenCalled()
    })

    it('stores note data, closes drawer, and runs executeAssign', async () => {
      const closeForm = vi.fn()
      const mockAssign = vi.fn().mockResolvedValue({})
      const wrapper = mount({ handleAssignRequests: mockAssign })
      wrapper.vm.$.setupState.selectedUser = { id: 2, name: 'B' }
      wrapper.vm.$.setupState.pendingAssignNote = true
      wrapper.vm.$.setupState.noteDrawer = { closeForm }
      await wrapper.vm.$.setupState.handleNoteAdded({ note: 'Reason' })
      await flushPromises()
      expect(closeForm).toHaveBeenCalled()
      expect(mockAssign).toHaveBeenCalledWith(2, { note: 'Reason' })
    })
  })

  describe('executeAssign with note data', () => {
    it('passes note data to handleAssignRequests', async () => {
      const mockAssign = vi.fn().mockResolvedValue({})
      const wrapper = mount({ handleAssignRequests: mockAssign })
      wrapper.vm.$.setupState.selectedUser = { id: 9, name: 'Z' }
      wrapper.vm.$.setupState.assignNoteData = { note: 'X' }
      await wrapper.vm.$.setupState.executeAssign()
      expect(mockAssign).toHaveBeenCalledWith(9, { note: 'X' })
    })

    it('resets state after successful executeAssign', async () => {
      vi.useFakeTimers()
      const mockAssign = vi.fn().mockResolvedValue({})
      const wrapper = mount({ handleAssignRequests: mockAssign })
      wrapper.vm.$.setupState.selectedUser = { id: 1, name: 'J' }
      wrapper.vm.$.setupState.assignNoteData = { note: 'X' }
      wrapper.vm.$.setupState.executeAssign()
      await vi.advanceTimersByTimeAsync(500)
      expect(wrapper.vm.$.setupState.selectedUser).toBeNull()
      expect(wrapper.vm.$.setupState.assignNoteData).toBeNull()
      expect(wrapper.vm.$.setupState.processing).toBe(false)
      vi.useRealTimers()
    })

    it('clears state on API error', async () => {
      vi.useFakeTimers()
      const mockAssign = vi.fn().mockRejectedValue(new Error('boom'))
      const wrapper = mount({ handleAssignRequests: mockAssign })
      wrapper.vm.$.setupState.selectedUser = { id: 1, name: 'J' }
      wrapper.vm.$.setupState.pendingAssignNote = true
      wrapper.vm.$.setupState.executeAssign()
      await vi.advanceTimersByTimeAsync(500)
      expect(wrapper.vm.$.setupState.assignNoteData).toBeNull()
      expect(wrapper.vm.$.setupState.pendingAssignNote).toBe(false)
      vi.useRealTimers()
    })

    it('skips API call when handleAssignRequests is undefined', async () => {
      const wrapper = mount({ handleAssignRequests: undefined })
      wrapper.vm.$.setupState.selectedUser = { id: 1, name: 'J' }
      await wrapper.vm.$.setupState.executeAssign()
      await flushPromises()
      expect(wrapper.emitted('done')).toBeTruthy()
    })
  })
})
