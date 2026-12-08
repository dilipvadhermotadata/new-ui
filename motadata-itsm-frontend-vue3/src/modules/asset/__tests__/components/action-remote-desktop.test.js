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

const mockGetRdpConfigurationApi = vi.fn().mockResolvedValue({ reasonRequired: false })
vi.mock('@modules/asset-management/api/rdp-configuration-api', () => ({
  getRdpConfigurationApi: (...args) => mockGetRdpConfigurationApi(...args),
}))

import RemoteDesktop from '../../components/action-menu-items/remote-desktop.vue'

describe('RemoteDesktop', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(RemoteDesktop, {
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
    expect(wrapper.vm.$options.name).toBe('RemoteDesktop')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders action menu text', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('remote_desktop')
  })

  it('renders FlotoConfirmModal', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('emits trigger on triggerAction and shows modal after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on handleConfirmAction when no handleRemoteDasktopAction', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleRemoteDasktopAction when provided', async () => {
    const mockAction = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ handleRemoteDasktopAction: mockAction })
    wrapper.vm.handleConfirmAction()
    expect(mockAction).toHaveBeenCalled()
  })

  it('initializes showModal as false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('initializes reason as empty string', () => {
    expect(wrapper.vm.reason).toBe('')
  })

  it('getRdpConfiguration calls API and stores config', async () => {
    const state = wrapper.vm.$.setupState
    await state.getRdpConfiguration()
    expect(state.rdpConfig).toBeDefined()
  })
})

describe('RemoteDesktop - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(RemoteDesktop, {
      props: { moduleName: 'asset_hardware', resourceId: 1 },
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — the reason FlotoFormItem only renders once the fetched RDP
// config reports reasonRequired, so drive that through the API mock.
// ---------------------------------------------------------------------------
describe('RemoteDesktop — reason v-model binding', () => {
  const mountWithReason = async (props = {}) => {
    mockGetRdpConfigurationApi.mockResolvedValue({ reasonRequired: true })
    const w = shallowMount(RemoteDesktop, {
      props: { moduleName: 'asset_hardware', ...props },
    })
    w.vm.showModal = true
    await flushRdpConfig(w)
    return w
  }

  const flushRdpConfig = async (w) => {
    await w.vm.$nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await w.vm.$nextTick()
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the reason FlotoFormItem when reasonRequired is true', async () => {
    const w = await mountWithReason()
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
  })

  it('does not render the reason FlotoFormItem when reasonRequired is false', async () => {
    mockGetRdpConfigurationApi.mockResolvedValue({ reasonRequired: false })
    const w = shallowMount(RemoteDesktop, { props: { moduleName: 'asset_hardware' } })
    w.vm.showModal = true
    await flushRdpConfig(w)
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(false)
  })

  it('updates reason when the FlotoFormItem emits update:modelValue', async () => {
    const w = await mountWithReason()
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'server down')
    expect(w.vm.reason).toBe('server down')
  })

  it('passes the required rules and textarea type to the reason FlotoFormItem', async () => {
    const w = await mountWithReason()
    const item = w.findComponent({ name: 'FlotoFormItem' })
    expect(item.attributes('rules')).toBe('required|min:1|max:100')
    expect(item.attributes('type')).toBe('textarea')
  })

  it('forwards the v-model reason to handleRemoteDasktopAction on confirm', async () => {
    const mockAction = vi.fn().mockResolvedValue({})
    const w = await mountWithReason({ handleRemoteDasktopAction: mockAction })
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'server down')
    w.vm.reasonForm = { validate: () => Promise.resolve() }
    w.vm.handleConfirmAction()
    await flushRdpConfig(w)
    expect(mockAction).toHaveBeenCalledWith('server down')
  })

  it('sends undefined instead of an empty reason when nothing was typed', async () => {
    const mockAction = vi.fn().mockResolvedValue({})
    mockGetRdpConfigurationApi.mockResolvedValue({ reasonRequired: false })
    const w = shallowMount(RemoteDesktop, {
      props: { moduleName: 'asset_hardware', handleRemoteDasktopAction: mockAction },
    })
    w.vm.handleConfirmAction()
    expect(mockAction).toHaveBeenCalledWith(undefined)
  })

  it('resets reason each time the modal is reopened', async () => {
    const w = await mountWithReason()
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'stale reason')
    w.vm.showModal = false
    await w.vm.$nextTick()
    w.vm.showModal = true
    await flushRdpConfig(w)
    expect(w.vm.reason).toBe('')
  })
})
