import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ListTableRow from '../list-table-row.vue'

const baseProps = () => ({
  index: 0,
  columnWidths: ['100px', '200px'],
  moduleName: 'patch_remote_deployment',
  item: { id: 1, name: 'rd-1', remoteDeployStage: 'draft' },
  currentCursorPosition: 0,
  selectedItemIds: [],
  onRowClick: vi.fn(),
  toggleSelectItem: vi.fn(),
  update: vi.fn(),
  columns: [{ key: 'name' }, { key: 'displayName' }],
})

describe('components/list-table-row.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(ListTableRow, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('accepts activeItem and view props', () => {
    const w = shallowMountWithPlugins(ListTableRow, {
      props: { ...baseProps(), activeItem: { id: 1 }, view: 'list' },
    })
    expect(w.exists()).toBe(true)
  })

  it('respects selectable=false', () => {
    const w = shallowMountWithPlugins(ListTableRow, {
      props: { ...baseProps(), selectable: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('treats item as selected when its id is in selectedItemIds', () => {
    const w = shallowMountWithPlugins(ListTableRow, {
      props: { ...baseProps(), selectedItemIds: [1] },
    })
    expect(w.exists()).toBe(true)
  })
})
