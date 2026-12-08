import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/status/helpers', () => ({ useStatusComputed: () => ({}) }))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      myAllowedModules: ref(['request.request_can_manage_solution']),
    }),
  }
})
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))
vi.mock('../../../ticket-api', () => ({
  bulkUpdateApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkUpdateRequestSolutionApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkUpdateProblemSolutionApi: vi.fn().mockResolvedValue({ failed: [] }),
}))
vi.mock('@/components/conversation/insert-response-template.vue', () => ({
  default: { name: 'InsertResponseTemplate', template: '<div />' },
}))
vi.mock('@/components/conversation/insert-knowledge.vue', () => ({
  default: { name: 'InsertKnowledge', template: '<div />' },
}))

import AddSolution from '../add-solution.vue'

const mountSolution = () =>
  shallowMount(AddSolution, { props: { selectedIds: [1, 2], moduleName: 'request' } })

describe('Ticket bulk AddSolution action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the drawer stays mounted, so the previous solution was resubmitted
  describe('reopening the drawer', () => {
    const dirty = (state) => {
      state.text = 'previous solution'
      state.attachments = [{ id: 1 }]
      state.fileList = [{ uid: 'a' }]
      state.processing = true
      state.showConfirmModal = true
    }

    it('open() clears text, attachments and file list from the previous bulk edit', () => {
      const wrapper = mountSolution()
      const state = wrapper.vm.$.setupState
      dirty(state)

      wrapper.vm.open()

      expect(state.text).toBe('')
      expect(state.attachments).toEqual([])
      expect(state.fileList).toEqual([])
      expect(state.processing).toBe(false)
      expect(state.showForm).toBe(true)
    })

    it('closes a leftover "update status?" confirm modal', () => {
      const wrapper = mountSolution()
      const state = wrapper.vm.$.setupState
      dirty(state)

      wrapper.vm.open()

      expect(state.showConfirmModal).toBe(false)
    })

    it('triggerAction clears the form after the 400ms dropdown-close delay', () => {
      const wrapper = mountSolution()
      const state = wrapper.vm.$.setupState
      dirty(state)

      state.triggerAction()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
      expect(state.text).toBe('previous solution')

      vi.advanceTimersByTime(400)

      expect(state.text).toBe('')
      expect(state.attachments).toEqual([])
      expect(state.showForm).toBe(true)
    })

    it('remounts the rich editor so it does not show stale content', () => {
      const wrapper = mountSolution()
      const state = wrapper.vm.$.setupState
      const before = state.renderCount

      wrapper.vm.open()

      expect(state.renderCount).toBe(before + 1)
    })
  })
})
