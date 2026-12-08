import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('../../../ai-management-api', () => ({
  getSimilarityConfigApi: vi.fn(() => Promise.resolve({})),
  updateSimilarityConfigApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TextIntelligence from '../text-intelligence.vue'

describe('views/ai-text-intelligence/text-intelligence.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(TextIntelligence)
    expect(w.exists()).toBe(true)
  })
})
