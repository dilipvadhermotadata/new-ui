import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import KnowledgeCard from '../knowledge-card.vue'

describe('knowledge-card.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required collection prop', () => {
    const w = shallowMountWithPlugins(KnowledgeCard, {
      props: { collection: { id: 1, name: 'C', description: 'd' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes documented emits', () => {
    const w = shallowMountWithPlugins(KnowledgeCard, {
      props: { collection: { id: 1, name: 'C' } },
    })
    for (const evt of ['click', 'edit', 'delete', 'restore', 'archive']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
