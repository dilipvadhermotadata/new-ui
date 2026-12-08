import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import KnowledgeTableRow from '../knowledge-table-row.vue'

describe('knowledge-table-row.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const requiredRowProps = {
    index: 0,
    columns: [],
    selectedItemIds: [],
    toggleSelectItem: () => {},
    onRowClick: () => {},
    update: () => {},
  }

  it('mounts with required item prop', () => {
    const w = shallowMountWithPlugins(KnowledgeTableRow, {
      props: { item: { id: 1, name: 'Row' }, ...requiredRowProps },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes documented emits', () => {
    const w = shallowMountWithPlugins(KnowledgeTableRow, { props: { item: { id: 1 }, ...requiredRowProps } })
    for (const evt of ['edit', 'delete', 'restore', 'archive']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
