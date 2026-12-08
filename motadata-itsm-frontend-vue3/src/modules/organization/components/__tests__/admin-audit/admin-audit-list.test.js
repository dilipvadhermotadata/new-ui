import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))

import AdminAuditList from '../../admin-audit/admin-audit-list.vue'

const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })

function mount(props = {}) {
  return shallowMount(AdminAuditList, { props: { fetchFn, ...props } })
}

describe('AdminAuditList component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('tableColumns excludes moduleName by default', () => {
    const cols = mount().vm.tableColumns
    expect(cols.map((c) => c.key)).not.toContain('moduleName')
  })

  it('tableColumns includes moduleName when not hidden', () => {
    const cols = mount({ hiddenColumns: [] }).vm.tableColumns
    expect(cols.map((c) => c.key)).toContain('moduleName')
  })

  it('tableColumns includes ipAddress by default (only moduleName is hidden by default)', () => {
    const cols = mount().vm.tableColumns
    expect(cols.map((c) => c.key)).toContain('ipAddress')
  })

  it('tableColumns includes ipAddress when not hidden', () => {
    const cols = mount({ hiddenColumns: [] }).vm.tableColumns
    expect(cols.map((c) => c.key)).toContain('ipAddress')
  })

  it('tableColumns excludes ipAddress when hidden', () => {
    const cols = mount({ hiddenColumns: ['ipAddress'] }).vm.tableColumns
    expect(cols.map((c) => c.key)).not.toContain('ipAddress')
  })

  it('tableColumns always includes eventName, createdAt, userName, text', () => {
    const keys = mount().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('eventName')
    expect(keys).toContain('createdAt')
    expect(keys).toContain('userName')
    expect(keys).toContain('text')
  })
})
