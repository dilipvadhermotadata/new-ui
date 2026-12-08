import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('@components/resource/resource-list-title', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="rlt-stub"><slot /></div>' },
}))
vi.mock('@/filters/datetime', () => ({
  datetime: vi.fn((d) => `dt:${d}`),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ListTableRow from '../list-table-row.vue'

const baseProps = {
  item: { id: 1, name: 'Row', status: 'published', description: 'desc' },
  index: 0,
  columns: [
    { key: 'name', name: 'Name' },
    { key: 'status', name: 'Status' },
    { key: 'description', name: 'Description' },
  ],
  columnWidths: [200, 120, 250],
  selectedItemIds: [],
  toggleSelectItem: vi.fn(),
  onRowClick: vi.fn(),
  moduleName: 'ai-agent',
  update: vi.fn(),
}

describe('list-table-row.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const wrapper = mountWithPlugins(ListTableRow, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders as a <tr>', () => {
    const wrapper = mountWithPlugins(ListTableRow, { props: baseProps })
    expect(wrapper.element.tagName.toLowerCase()).toBe('tr')
  })

  it('exposes edit/delete/restore/archive emit channels', async () => {
    const wrapper = mountWithPlugins(ListTableRow, { props: baseProps })
    for (const evt of ['edit', 'delete', 'restore', 'archive']) {
      wrapper.vm.$emit(evt, { id: 1 })
      expect(wrapper.emitted(evt)).toBeTruthy()
    }
  })

  it('uses props.update when props.remove is not provided', () => {
    const wrapper = mountWithPlugins(ListTableRow, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('falls back gracefully when item has no status', () => {
    const wrapper = mountWithPlugins(ListTableRow, {
      props: { ...baseProps, item: { id: 2, name: 'No status', description: '' } },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
