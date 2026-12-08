/**
 * Test type: Component (shallow)
 * Covers: views/view.vue — AssetView
 *  - renders the DetailView with the route's assetType / id
 *  - delete navigates back to the asset list for that assetType
 *  - owns no prev/next wiring — DetailHeaderV2 does that
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '100' },
    query: {},
    meta: {},
    name: 'asset.view',
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...opts })),
  }),
}))

const mockBusOn = vi.fn()
vi.mock('@utils/emitter', () => ({
  default: { on: (...args) => mockBusOn(...args), off: vi.fn() },
}))

vi.mock('../../components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    props: ['useTransition', 'moduleName', 'resourceId'],
    emits: ['delete'],
    template: '<div class="stub-DetailView" />',
  },
}))

import AssetView from '../../views/view.vue'

describe('AssetView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountView = () => shallowMount(AssetView)

  it('has the AssetView component name', () => {
    expect(AssetView.name).toBe('AssetView')
  })

  it('renders the DetailView with the route assetType and id', () => {
    const detail = mountView().findComponent({ name: 'DetailView' })
    expect(detail.exists()).toBe(true)
    expect(detail.props('moduleName')).toBe('asset_hardware')
    expect(detail.props('resourceId')).toBe('100')
    expect(detail.props('useTransition')).toBe(true)
  })

  it('navigates to the asset list for that assetType when the record is deleted', () => {
    const wrapper = mountView()
    wrapper.findComponent({ name: 'DetailView' }).vm.$emit('delete')
    expect(mockPush).toHaveBeenCalledWith({
      name: 'asset',
      params: { assetType: 'asset_hardware' },
    })
  })

  it('registers no prev/next keyboard listeners of its own', () => {
    mountView()
    expect(mockBusOn).not.toHaveBeenCalled()
  })
})
