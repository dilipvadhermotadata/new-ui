import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('../../components/asset-form-edit.vue', () => ({
  default: { name: 'AssetFormEdit', template: '<div />', props: ['assetModel'] },
}))

vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))

import AssetFormEditModal from '../../components/asset-form-edit-modal.vue'

describe('AssetFormEditModal', () => {
  let wrapper

  const defaultProps = {
    assetModel: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(AssetFormEditModal, {
      props: { ...defaultProps, ...props },
      global: { renderStubDefaultSlot: true },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('AssetFormEditModal')
  })

  it('renders FormHelperProvider', () => {
    const provider = wrapper.findComponent({ name: 'FormHelperProvider' })
    expect(provider.exists()).toBe(true)
  })

  it('renders AssetFormEdit inside FormHelperProvider', () => {
    const formEdit = wrapper.findComponent({ name: 'AssetFormEdit' })
    expect(formEdit.exists()).toBe(true)
  })

  it('passes assetModel prop to AssetFormEdit', () => {
    const formEdit = wrapper.findComponent({ name: 'AssetFormEdit' })
    expect(formEdit.props('assetModel')).toBe('asset_hardware')
  })

  it('accepts different assetModel values', () => {
    wrapper = createWrapper({ assetModel: 'asset_software' })
    const formEdit = wrapper.findComponent({ name: 'AssetFormEdit' })
    expect(formEdit.props('assetModel')).toBe('asset_software')
  })
})
