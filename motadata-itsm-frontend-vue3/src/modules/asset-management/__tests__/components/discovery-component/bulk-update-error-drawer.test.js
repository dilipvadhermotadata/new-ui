import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/components/table/resizable-table.vue', () => ({ default: { name: 'ResizableTable', template: '<span><slot/></span>' } }))
vi.mock('@/components/resource/resource-list-title.vue', () => ({ default: { name: 'ResourceListTitle', template: '<span/>' } }))

import BulkUpdateErrorDrawer from '@/modules/asset-management/components/discovery-component/bulk-update-error-drawer.vue'

describe('BulkUpdateErrorDrawer', () => {
  let wrapper
  const errors = [
    { id: 1, name: 'item-1', subject: 'Item 1', message: 'Error 1' },
    { id: 2, name: 'item-2', subject: 'Item 2', message: 'Error 2' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { errors, moduleName: 'asset_hardware' },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen defaults to false', () => {
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('accepts errors prop', () => {
    expect(wrapper.props('errors')).toHaveLength(2)
  })

  it('accepts moduleName prop', () => {
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('renders with empty errors', () => {
    const w = shallowMount(BulkUpdateErrorDrawer, {
      props: { errors: [], moduleName: 'test' },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})
