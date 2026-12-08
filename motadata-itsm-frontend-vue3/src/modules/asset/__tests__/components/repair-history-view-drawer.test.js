import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v || '---'),
}))

vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@components/data-picker/asset-movement-repair-type-picker.vue', () => ({
  default: { name: 'AssetMovementRepairTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', template: '<div />' },
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))

import RepairHistoryViewDrawer from '../../components/history/repair-history-view-drawer.vue'

describe('RepairHistoryViewDrawer', () => {
  const defaultProps = {
    show: false,
    history: null,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(RepairHistoryViewDrawer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('RepairHistoryViewDrawer')
  })

  it('renders FlotoDrawer', () => {
    const wrapper = wrap()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('passes show prop to FlotoDrawer as open', () => {
    const wrapper = wrap({ show: true })
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.attributes('open')).toBeDefined()
  })

  it('does not render history details when history is null', () => {
    const wrapper = wrap({ history: null })
    expect(wrapper.html()).not.toContain('send_to_repair_details')
  })

  it('emits update:show when drawer hides', async () => {
    const wrapper = wrap({ show: true })
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('hide')
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('defaults show to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('show')).toBe(false)
  })

  it('defaults history to undefined', () => {
    const wrapper = shallowMount(RepairHistoryViewDrawer, {
      props: { show: false },
    })
    expect(wrapper.props('history')).toBeUndefined()
  })

  it('handleDrawerHide emits update:show false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleDrawerHide()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })
})

describe('RepairHistoryViewDrawer - fetchAssetData', () => {
  it('has fetchAssetData function available', () => {
    const wrapper = shallowMount(RepairHistoryViewDrawer, {
      props: { show: false, history: null },
    })
    const state = wrapper.vm.$.setupState
    expect(typeof state.fetchAssetData).toBe('function')
  })
})
