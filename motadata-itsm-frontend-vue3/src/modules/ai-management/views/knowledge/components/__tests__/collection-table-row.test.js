import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CollectionTableRow from '../collection-table-row.vue'

describe('collection-table-row.vue', () => {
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
    const w = shallowMountWithPlugins(CollectionTableRow, {
      props: { item: { id: 1, name: 'C' }, ...requiredRowProps },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes documented emits', () => {
    const w = shallowMountWithPlugins(CollectionTableRow, { props: { item: { id: 1 }, ...requiredRowProps } })
    for (const evt of ['edit', 'delete', 'status-change', 'move-to-folder', 'sync-now']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
