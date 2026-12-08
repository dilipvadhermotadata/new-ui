import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../../ticket-api', () => ({
  bulkUpdateDiagnosisApi: vi.fn().mockResolvedValue({ failed: [] }),
}))
vi.mock('@/components/conversation/insert-response-template.vue', () => ({
  default: { name: 'InsertResponseTemplate', template: '<div />' },
}))
vi.mock('@/components/conversation/insert-knowledge.vue', () => ({
  default: { name: 'InsertKnowledge', template: '<div />' },
}))

import AddDiagnosis from '../add-diagnosis.vue'

const mountDiagnosis = () =>
  shallowMount(AddDiagnosis, { props: { selectedIds: [1, 2], moduleName: 'problem' } })

describe('Ticket bulk AddDiagnosis action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the drawer stays mounted, so the previous diagnosis was resubmitted
  describe('reopening the drawer', () => {
    const dirty = (state) => {
      state.text = 'previous diagnosis'
      state.attachments = [{ id: 1 }]
      state.fileList = [{ uid: 'a' }]
      state.processing = true
    }

    it('open() clears text, attachments and file list from the previous bulk edit', () => {
      const wrapper = mountDiagnosis()
      const state = wrapper.vm.$.setupState
      dirty(state)

      wrapper.vm.open()

      expect(state.text).toBe('')
      expect(state.attachments).toEqual([])
      expect(state.fileList).toEqual([])
      expect(state.processing).toBe(false)
      expect(state.showForm).toBe(true)
    })

    it('triggerAction clears the form after the 400ms dropdown-close delay', () => {
      const wrapper = mountDiagnosis()
      const state = wrapper.vm.$.setupState
      dirty(state)

      wrapper.vm.triggerAction()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
      expect(state.text).toBe('previous diagnosis')

      vi.advanceTimersByTime(400)

      expect(state.text).toBe('')
      expect(state.attachments).toEqual([])
      expect(state.showForm).toBe(true)
    })

    it('remounts the rich editor so it does not show stale content', () => {
      const wrapper = mountDiagnosis()
      const state = wrapper.vm.$.setupState
      const before = state.renderCount

      wrapper.vm.open()

      expect(state.renderCount).toBe(before + 1)
    })
  })
})
