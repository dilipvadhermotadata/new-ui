import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  }),
}))
vi.mock('@modules/sla/sla-api', () => ({
  getSlasApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import { shallowMount } from '@vue/test-utils'
import SlaList from '../sla-list.vue'

function mount(props = {}) {
  return shallowMount(SlaList, {
    props: {
      ...props,
    },
  })
}

describe('SlaList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = mount()
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('actionSticked starts as empty array', () => {
    const wrapper = mount()
    expect(wrapper.vm.actionSticked).toEqual([])
  })

  it('tableColumns includes name, slaType, moduleName keys', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('slaType')
    expect(keys).toContain('moduleName')
  })

  it('tableColumns adds actions column when hasActions is true', () => {
    const wrapper = mount({ hasActions: true })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns does not include actions column by default', () => {
    const wrapper = mount({ hasActions: false })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('stickActionFor adds item id to actionSticked', () => {
    const wrapper = mount()
    wrapper.vm.stickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item id from actionSticked', () => {
    const wrapper = mount()
    wrapper.vm.actionSticked = [5, 10]
    wrapper.vm.unStickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked).not.toContain(5)
    expect(wrapper.vm.actionSticked).toContain(10)
  })

  it('stickActionFor deduplicates ids', () => {
    const wrapper = mount()
    wrapper.vm.stickActionFor({ id: 5 })
    wrapper.vm.stickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked.filter((id) => id === 5)).toHaveLength(1)
  })

  it('slaFetchFn calls provided fetchFn when passed as prop', async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ items: [], total: 0 }))
    const wrapper = mount({ fetchFn, moduleName: 'request' })
    await wrapper.vm.slaFetchFn(10, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('slaFetchFn calls getSlasApi when no fetchFn provided', async () => {
    const { getSlasApi } = await import('@modules/sla/sla-api')
    const wrapper = mount({ moduleName: 'request' })
    await wrapper.vm.slaFetchFn(10, 0)
    expect(getSlasApi).toHaveBeenCalled()
  })
})
