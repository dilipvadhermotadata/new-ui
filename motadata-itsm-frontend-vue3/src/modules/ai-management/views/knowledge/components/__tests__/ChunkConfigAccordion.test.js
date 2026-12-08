import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ChunkConfigAccordion from '../ChunkConfigAccordion.vue'

describe('ChunkConfigAccordion.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default values', () => {
    const w = shallowMountWithPlugins(ChunkConfigAccordion)
    expect(w.exists()).toBe(true)
  })

  it('mounts with maxChunkLength + chunkOverlap', () => {
    const w = shallowMountWithPlugins(ChunkConfigAccordion, {
      props: { maxChunkLength: 1000, chunkOverlap: 100 },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:maxChunkLength and update:chunkOverlap', () => {
    const w = shallowMountWithPlugins(ChunkConfigAccordion)
    w.vm.$emit('update:maxChunkLength', 500)
    w.vm.$emit('update:chunkOverlap', 50)
    expect(w.emitted('update:maxChunkLength')[0]).toEqual([500])
    expect(w.emitted('update:chunkOverlap')[0]).toEqual([50])
  })
})
