import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/status/helpers', () => ({ useStatusComputed: () => ({}) }))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
    getQualifiedFields: vi.fn(() => ({})),
  }),
}))
vi.mock('@/state/msp-config/helpers', async () => {
  const { ref } = await import('vue')
  return { useMspConfigComputed: () => ({ enableMsp: ref(false) }) }
})
vi.mock('@/state/form/helpers', () => ({ useFormComputed: () => ({}) }))
vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
  bulkActionsSupportedFields: [],
}))
vi.mock('../../../ticket-api', () => ({
  bulkUpdateApi: vi.fn().mockResolvedValue({ failed: [] }),
}))
vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))

import Update from '../update.vue'

const mountUpdate = () =>
  shallowMount(Update, { props: { selectedIds: [1, 2], moduleName: 'request' } })

describe('Ticket bulk Update action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the drawer stays mounted, so values from the previous batch were resubmitted
  describe('reopening the drawer', () => {
    it('open() drops fields left from a previous bulk edit', () => {
      const wrapper = mountUpdate()
      const state = wrapper.vm.$.setupState

      wrapper.vm.open()
      state.toggleField(7, 'priorityId')
      state.toggleField(3, 'statusId')
      state.processing = true

      wrapper.vm.open()

      expect(state.formData).toEqual({ note: {}, append: true })
      expect(state.processing).toBe(false)
      expect(state.showForm).toBe(true)
    })

    it('a cancelled edit is not carried into the next open', () => {
      const wrapper = mountUpdate()
      const state = wrapper.vm.$.setupState

      wrapper.vm.open()
      state.toggleField(7, 'priorityId')
      state.showForm = false

      wrapper.vm.open()

      expect(state.formData).not.toHaveProperty('priorityId')
    })

    it('triggerAction resets the form after the 400ms dropdown-close delay', () => {
      const wrapper = mountUpdate()
      const state = wrapper.vm.$.setupState
      state.toggleField(7, 'priorityId')

      state.triggerAction()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
      expect(state.showForm).toBe(false)

      vi.advanceTimersByTime(400)

      expect(state.formData).toEqual({ note: {}, append: true })
      expect(state.showForm).toBe(true)
    })

    it('hands out a fresh formData object on every open (no shared reference)', () => {
      const wrapper = mountUpdate()
      const state = wrapper.vm.$.setupState

      wrapper.vm.open()
      const first = state.formData
      first.note.leftover = 'x'

      wrapper.vm.open()

      expect(state.formData).not.toBe(first)
      expect(state.formData.note).toEqual({})
    })
  })
})
