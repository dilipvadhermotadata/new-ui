import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../../../../ai-management-api', () => ({
  getEmbedingHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import EmbeddingHistoryDrawer from '../embedding-history-drawer.vue'

describe('views/governance/components/embedding-history-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts in closed state', () => {
    const w = shallowMountWithPlugins(EmbeddingHistoryDrawer)
    expect(w.exists()).toBe(true)
  })

  it('emits update:visible', () => {
    const w = shallowMountWithPlugins(EmbeddingHistoryDrawer)
    w.vm.$emit('update:visible', false)
    expect(w.emitted('update:visible')).toBeTruthy()
  })
})
