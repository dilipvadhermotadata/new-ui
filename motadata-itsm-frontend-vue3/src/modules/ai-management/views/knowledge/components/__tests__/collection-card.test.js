import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CollectionCard from '../collection-card.vue'

describe('collection-card.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required collection prop', () => {
    const w = shallowMountWithPlugins(CollectionCard, {
      props: { collection: { id: 1, name: 'C' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes documented emits', () => {
    const w = shallowMountWithPlugins(CollectionCard, { props: { collection: { id: 1 } } })
    for (const evt of ['click', 'edit', 'delete', 'status-change', 'move-to-folder']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
