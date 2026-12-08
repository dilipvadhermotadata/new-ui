import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: () => ({ href: '/asset/1' }) }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => val,
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn().mockReturnValue({ name: 'asset-view', params: { id: 1 } }),
  }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', ASSET_HARDWARE: 'asset_hardware', ASSET_NON_IT: 'asset_non_it' },
}))

import SoftwareAssetItem from '../../components/action-menu-items/consolidate/software-asset-item.vue'

describe('SoftwareAssetItem', () => {
  let wrapper

  const defaultProps = {
    asset: {
      id: 101,
      name: 'SW-001',
      displayName: 'Test Software',
      statusId: 1,
      createdAt: 1700000000000,
    },
    isPrimary: false,
    moduleName: 'asset_software',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(SoftwareAssetItem, {
      props: { ...defaultProps, ...props },
      global: {
        mocks: {
          $router: { resolve: () => ({ href: '/asset/1' }) },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the asset display name', () => {
    expect(wrapper.text()).toContain('Test Software')
  })

  it('renders the asset name with colon when present', () => {
    expect(wrapper.text()).toContain('SW-001')
  })

  it('renders hierarchy-item container', () => {
    expect(wrapper.find('.hierarchy-item').exists()).toBe(true)
  })

  it('applies shadow class when isPrimary is true', () => {
    wrapper = createWrapper({ isPrimary: true })
    expect(wrapper.find('.shadow-md').exists()).toBe(true)
  })

  it('does not apply shadow class when isPrimary is false', () => {
    expect(wrapper.find('.shadow-md').exists()).toBe(false)
  })

  it('receives correct asset prop', () => {
    expect(wrapper.props('asset').id).toBe(101)
  })

  it('receives correct moduleName prop', () => {
    expect(wrapper.props('moduleName')).toBe('asset_software')
  })
})
