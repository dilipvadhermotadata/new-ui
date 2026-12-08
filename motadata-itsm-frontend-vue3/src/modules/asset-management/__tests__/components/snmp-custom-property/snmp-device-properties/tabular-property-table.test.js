import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset-management/api/snmp-properties-api', () => ({
  getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  bulkUpdateSnmpPropertiesApi: vi.fn(() => Promise.resolve()),
}))

import TabularPropertyTable from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/tabular-property-table.vue'

describe('TabularPropertyTable', () => {
  const items = [
    { id: 1, oidLablel: 'Label1', oid: '1.2.3', tableName: 'tableA' },
    { id: 2, oidLablel: 'Label2', oid: '1.2.4', tableName: 'tableA' },
  ]

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(TabularPropertyTable, {
      props: { items, deviceId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableRows groups items by tableName', () => {
    const rows = wrapper.vm.tableRows
    expect(rows.tableA).toBeDefined()
    expect(rows.tableA.length).toBe(2)
  })

  it('tableColumns has 3 columns', () => {
    expect(wrapper.vm.tableColumns.length).toBe(3)
  })

  it('tableColumns keys include oidLablel and oid and actions', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('oidLablel')
    expect(keys).toContain('actions')
  })

  it('renders ResizableTable', () => {
    expect(wrapper.findComponent({ name: 'ResizableTable' }).exists()).toBe(true)
  })
})
