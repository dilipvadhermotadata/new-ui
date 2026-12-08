import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/asset-type/helpers', async () => {
  const { ref } = await import('vue')
  return { useAssetTypeComputed: () => ({ assetTypes: ref([]) }) }
})
vi.mock('@/state/ci-type/helpers', async () => {
  const { ref } = await import('vue')
  return { useCiTypeComputed: () => ({ ciTypes: ref([]) }) }
})
vi.mock('@/state/form/helpers', async () => {
  const { ref } = await import('vue')
  return { useFormComputed: () => ({ assetForm: ref({ fields: [] }) }) }
})
vi.mock('@/state/msp-config/helpers', async () => {
  const { ref } = await import('vue')
  return { useMspConfigComputed: () => ({ enableMsp: ref(false) }) }
})
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
}))
vi.mock('@data/form', () => ({ flattenFields: vi.fn((fields) => fields || []) }))
vi.mock('../../../asset-api', () => ({
  bulkUpdateApi: vi.fn().mockResolvedValue({ failed: [] }),
}))

import Update from '../update.vue'

const mountUpdate = () =>
  shallowMount(Update, { props: { selectedIds: [1, 2], moduleName: 'asset_hardware' } })

describe('Asset bulk Update action-menu-item', () => {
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
      state.toggleField(7, 'statusId')
      state.toggleField('2026-01-01', 'warrantyStartDate')
      state.processing = true

      wrapper.vm.open()

      expect(state.formData).toEqual({ append: true })
      expect(state.processing).toBe(false)
      expect(state.showForm).toBe(true)
    })

    it('a cancelled edit is not carried into the next open', () => {
      const wrapper = mountUpdate()
      const state = wrapper.vm.$.setupState

      wrapper.vm.open()
      state.toggleField(7, 'statusId')
      state.showForm = false

      wrapper.vm.open()

      expect(state.formData).not.toHaveProperty('statusId')
    })

    it('triggerAction resets the form after the 400ms dropdown-close delay', () => {
      const wrapper = mountUpdate()
      const state = wrapper.vm.$.setupState
      state.toggleField(7, 'statusId')

      state.triggerAction()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
      expect(state.showForm).toBe(false)

      vi.advanceTimersByTime(400)

      expect(state.formData).toEqual({ append: true })
      expect(state.showForm).toBe(true)
    })
  })
})
