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

const mockScanNowApi = vi.fn().mockResolvedValue({})
vi.mock('../../asset-api', () => ({
  scanNowApi: (...args) => mockScanNowApi(...args),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

vi.mock('@components/item-selection-list/network-list.vue', () => ({
  default: {
    name: 'NetworkSelectionList',
    template: '<div />',
    props: ['selectable', 'searchable'],
  },
}))

import ScanNow from '../../components/action-menu-items/scan-now.vue'

describe('ScanNow', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    resourceId: 101,
    updateApi: vi.fn().mockResolvedValue({}),
  }

  const createWrapper = (props = {}) => {
    return shallowMount(ScanNow, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders the scan now action link', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('scan_now')
  })

  it('renders MIcon with search-plus icon', () => {
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
  })

  it('emits trigger event when action link is clicked', async () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('shows confirm modal after trigger action with timeout', async () => {
    vi.useFakeTimers()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('calls scanNowApi on confirm and emits done', async () => {
    mockScanNowApi.mockResolvedValue({})
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(mockScanNowApi).toHaveBeenCalledWith(101)
  })

  it('shows network selection drawer on networkError response', async () => {
    mockScanNowApi.mockResolvedValue({ networkError: true })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showNetworkSelectionDrawer).toBe(true)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('hides modal and drawer on successful scan', async () => {
    mockScanNowApi.mockResolvedValue({ networkError: false })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.vm.showNetworkSelectionDrawer).toBe(false)
  })

  it('hides drawer and resets networks on hideDrawer', () => {
    wrapper.vm.selectedNetworks = [{ id: 1 }]
    wrapper.vm.showNetworkSelectionDrawer = true
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.selectedNetworks).toEqual([])
    expect(wrapper.vm.showNetworkSelectionDrawer).toBe(false)
  })

  // ── Additional function coverage tests ──

  it('setSelectedNetwork stores provided networks', () => {
    const networks = [{ id: 10, name: 'Net1' }]
    wrapper.vm.setSelectedNetwork(networks)
    expect(wrapper.vm.selectedNetworks).toEqual(networks)
  })

  it('handleAddNetworks calls updateApi with networkId then handleConfirmAction', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ updateApi })
    wrapper.vm.selectedNetworks = [{ id: 42 }]
    mockScanNowApi.mockResolvedValue({})
    await wrapper.vm.handleAddNetworks()
    expect(updateApi).toHaveBeenCalledWith({ networkId: 42 })
    expect(mockScanNowApi).toHaveBeenCalled()
  })

  it('handleConfirmAction calls errorToast on API failure', async () => {
    const { errorToast } = await import('@motadata/ui')
    mockScanNowApi.mockRejectedValue({ response: { data: { userMessage: 'fail' } } })
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(errorToast).toHaveBeenCalledWith('fail')
    expect(wrapper.vm.showModal).toBe(false)
  })
})

describe('ScanNow - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(ScanNow, {
      props: { moduleName: 'asset_hardware', resourceId: 1 },
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('renders the shared outline MButton instead of a link when as-button is set', async () => {
    const wrapper = shallowMount(ScanNow, {
      props: { moduleName: 'asset_hardware', resourceId: 1, updateApi: vi.fn(), asButton: true },
    })
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
    const button = wrapper.findComponent({ name: 'MButton' })
    expect(button.exists()).toBe(true)
    expect(button.attributes('variant')).toBe('outline')
    expect(wrapper.find('.action-menu-text').exists()).toBe(false)
    await button.vm.$emit('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })
})
