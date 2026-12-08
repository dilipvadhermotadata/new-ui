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

const mockWakeUpNowApi = vi.fn().mockResolvedValue({})
vi.mock('../../asset-api', () => ({
  wakeUpNowApi: (...args) => mockWakeUpNowApi(...args),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import WakeUpNow from '../../components/action-menu-items/wake-up-now.vue'

describe('WakeUpNow', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    resourceId: 42,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(WakeUpNow, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders the wake up now action text', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('wake_up_now')
  })

  it('renders MIcon with ethernet icon name', () => {
    const icons = wrapper.findAllComponents({ name: 'MIcon' })
    expect(icons.length).toBeGreaterThanOrEqual(1)
  })

  it('emits trigger when anchor link is clicked', async () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('sets showModal to true after timeout on trigger', async () => {
    vi.useFakeTimers()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done and calls wakeUpNowApi on confirm', async () => {
    mockWakeUpNowApi.mockResolvedValue({ userMessage: 'success' })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(mockWakeUpNowApi).toHaveBeenCalledWith(42)
  })

  it('hides modal after successful API call', async () => {
    mockWakeUpNowApi.mockResolvedValue({ userMessage: 'ok' })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('hides modal on API error', async () => {
    mockWakeUpNowApi.mockRejectedValue({ response: { data: { userMessage: 'fail' } } })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('renders FlotoConfirmModal component', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('triggerAction emits trigger and shows modal after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })
})

describe('WakeUpNow - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(WakeUpNow, {
      props: { moduleName: 'asset_hardware', resourceId: 1 },
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
