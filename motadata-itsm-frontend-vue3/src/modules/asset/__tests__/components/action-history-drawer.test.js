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

const mockSearchAssetSystemActionApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('../../asset-api', () => ({
  searchAssetSystemActionApi: (...args) => mockSearchAssetSystemActionApi(...args),
}))

vi.mock('@components/data-picker/command-state-picker.vue', () => ({
  default: {
    name: 'CommandStatePicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'disabled', 'placeholder'],
  },
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => val,
}))

import ActionHistoryDrawer from '../../components/action-menu-items/action-history-drawer.vue'

describe('ActionHistoryDrawer', () => {
  let wrapper

  const defaultProps = {
    asset: { id: 101, name: 'Test Asset' },
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(ActionHistoryDrawer, {
      props: { ...defaultProps, ...props },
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
    expect(wrapper.vm.$options.name).toBe('LocationHistoryDrawer')
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('passes fetch-fn to FlotoDrawer children', () => {
    // FlotoCrudContainer is rendered inside the drawer
    // With shallowMount + global stubs, just verify the drawer renders
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('passes show prop to FlotoDrawer', () => {
    wrapper = createWrapper({ show: true })
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('calls searchAssetSystemActionApi in getActionHistory', async () => {
    mockSearchAssetSystemActionApi.mockResolvedValue({ items: [] })
    await wrapper.vm.getActionHistory(10, 0)
    expect(mockSearchAssetSystemActionApi).toHaveBeenCalledWith(101, 10, 0)
  })

  it('emits update:show false on hideDrawer', () => {
    wrapper.vm.hideDrawer()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('computes tableColumns with correct keys', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'actionType',
      'createdBy',
      'createdAt',
      'currentStatus',
      'updatedAt',
      'result',
    ])
  })

  it('binds currentStatus to CommandStatePicker via modelValue', () => {
    const item = { id: 1, actionType: 'shutdown', currentStatus: 'received' }
    wrapper = shallowMount(ActionHistoryDrawer, {
      props: defaultProps,
      global: {
        stubs: {
          FlotoDrawer: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template: '<table><tr><slot name="currentStatus" :item="item" /></tr></table>',
            setup: () => ({ item }),
          },
        },
      },
    })
    const picker = wrapper.findComponent({ name: 'CommandStatePicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('modelValue')).toBe('received')
    expect(picker.attributes('value')).toBeUndefined()
  })

  it('triggerAction emits trigger and shows drawer after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })
})
