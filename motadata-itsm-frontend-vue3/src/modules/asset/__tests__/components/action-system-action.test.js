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

const mockSystemActionApi = vi.fn().mockResolvedValue({})
vi.mock('../../asset-api', () => ({
  systemActionApi: (...args) => mockSystemActionApi(...args),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import SystemAction from '../../components/action-menu-items/system-action.vue'

describe('SystemAction', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    resourceId: 10,
    systemAction: 'shutdown',
    iconName: 'power-off',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(SystemAction, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders the system action text based on systemAction prop', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('shutdown')
  })

  it('renders MIcon with the provided iconName', () => {
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
  })

  it('emits trigger when anchor link is clicked', async () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('sets showModal after timeout on trigger', async () => {
    vi.useFakeTimers()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('calls systemActionApi by default on confirm', async () => {
    mockSystemActionApi.mockResolvedValue({})
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(mockSystemActionApi).toHaveBeenCalledWith('shutdown', 10)
  })

  it('uses custom fetchFn when provided', async () => {
    const customFetchFn = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ fetchFn: customFetchFn })
    await wrapper.vm.handleConfirmAction()
    expect(customFetchFn).toHaveBeenCalledWith('shutdown', 10)
    expect(mockSystemActionApi).not.toHaveBeenCalled()
  })

  it('hides modal on success', async () => {
    mockSystemActionApi.mockResolvedValue({ networkError: false })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('hides modal on API error', async () => {
    mockSystemActionApi.mockRejectedValue({ response: { data: { userMessage: 'err' } } })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction emits trigger and shows modal after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  // ── Bug 41929: labelKey decouples displayed text from the API verb ──
  describe('labelKey (Bug 41929)', () => {
    it('falls back to systemAction for the displayed label when labelKey is empty', () => {
      const w = shallowMount(SystemAction, {
        props: { ...defaultProps, systemAction: 'restart', labelKey: '' },
      })
      expect(w.find('.action-menu-text').text()).toBe('restart')
    })

    it('uses labelKey for the displayed label when provided', () => {
      const w = shallowMount(SystemAction, {
        props: { ...defaultProps, systemAction: 'restart', labelKey: 'reboot' },
      })
      // Label reads from labelKey ("reboot") — user-facing convention preserved.
      expect(w.find('.action-menu-text').text()).toBe('reboot')
    })

    it('still sends the backend systemAction verb to the API regardless of labelKey', async () => {
      const w = shallowMount(SystemAction, {
        props: { ...defaultProps, systemAction: 'restart', labelKey: 'reboot' },
      })
      mockSystemActionApi.mockResolvedValue({})
      await w.vm.handleConfirmAction()
      // API receives `restart` (canonical backend verb), NOT `reboot`. This is the
      // exact assertion that would have caught the original bug.
      expect(mockSystemActionApi).toHaveBeenCalledWith('restart', 10)
      expect(mockSystemActionApi).not.toHaveBeenCalledWith('reboot', expect.anything())
    })
  })
})

describe('SystemAction - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(SystemAction, {
      props: {
        moduleName: 'asset_hardware',
        resourceId: 1,
        systemAction: 'shutdown',
        iconName: 'power-off',
      },
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
