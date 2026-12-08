import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

const mockTestProxyServerConfigApi = vi.fn().mockResolvedValue(true)
vi.mock('@modules/patch-management/patch-management-api', () => ({
  testProxyServerConfigApi: (...a) => mockTestProxyServerConfigApi(...a),
}))

import ProxyTestConnectionBtn from '../proxy-test-connection-btn.vue'

function mount(props = {}) {
  return shallowMount(ProxyTestConnectionBtn, {
    props: {
      item: { id: 1, proxyType: 'configure_manually' },
      ...props,
    },
  })
}

describe('ProxyTestConnectionBtn component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with isPopoverOpen = false', () => {
    expect(mount().vm.isPopoverOpen).toBe(false)
  })

  it('starts with testConnectionProcessing = false', () => {
    expect(mount().vm.testConnectionProcessing).toBe(false)
  })

  it('hideMenu resets formData and emits hide', () => {
    const wrapper = mount()
    wrapper.vm.formData.testUrl = 'https://example.com'
    wrapper.vm.hideMenu()
    expect(wrapper.vm.formData.testUrl).toBe('')
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.vm.isPopoverOpen).toBe(false)
  })

  it('handleTestConnection calls testProxyServerConnection when validate resolves true', async () => {
    const wrapper = mount({ validate: () => Promise.resolve(true) })
    wrapper.vm.formData.testUrl = 'https://example.com'
    wrapper.vm.handleTestConnection()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockTestProxyServerConfigApi).toHaveBeenCalled()
  })

  it('handleTestConnection does not call api when validate resolves false', async () => {
    const wrapper = mount({ validate: () => Promise.resolve(false) })
    wrapper.vm.handleTestConnection()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockTestProxyServerConfigApi).not.toHaveBeenCalled()
  })

  it('testProxyServerConnection sets testConnectionProcessing to true', () => {
    const wrapper = mount()
    wrapper.vm.testProxyServerConnection()
    expect(wrapper.vm.testConnectionProcessing).toBe(true)
  })

  it('testProxyServerConnection passes item and testUrl to API', async () => {
    const wrapper = mount({ item: { id: 5, proxyType: 'configure_manually' } })
    wrapper.vm.formData.testUrl = 'https://test.com'
    await wrapper.vm.testProxyServerConnection()
    expect(mockTestProxyServerConfigApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 5, testUrl: 'https://test.com' })
    )
  })

  it('testProxyServerConnection resets processing after success', async () => {
    const wrapper = mount()
    await wrapper.vm.testProxyServerConnection()
    expect(wrapper.vm.testConnectionProcessing).toBe(false)
  })

  it('testProxyServerConnection calls hideMenu after completion', async () => {
    const wrapper = mount()
    wrapper.vm.isPopoverOpen = true
    wrapper.vm.formData.testUrl = 'https://example.com'
    await wrapper.vm.testProxyServerConnection()
    expect(wrapper.vm.isPopoverOpen).toBe(false)
    expect(wrapper.vm.formData.testUrl).toBe('')
  })

  it('handleTestConnection awaits validate before calling API', async () => {
    let resolveValidate
    const validatePromise = new Promise((res) => { resolveValidate = res })
    const wrapper = mount({ validate: () => validatePromise })
    wrapper.vm.handleTestConnection()
    expect(mockTestProxyServerConfigApi).not.toHaveBeenCalled()
    resolveValidate(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(mockTestProxyServerConfigApi).toHaveBeenCalled()
  })

  it('testProxyServerConnection handles API rejection gracefully', async () => {
    mockTestProxyServerConfigApi.mockRejectedValueOnce({
      response: { data: { userMessage: 'Connection refused' } },
    })
    const wrapper = mount()
    await wrapper.vm.testProxyServerConnection()
    expect(wrapper.vm.testConnectionProcessing).toBe(false)
  })

  it('testProxyServerConnection handles API rejection without response data', async () => {
    mockTestProxyServerConfigApi.mockRejectedValueOnce(new Error('Network error'))
    const wrapper = mount()
    await wrapper.vm.testProxyServerConnection()
    expect(wrapper.vm.testConnectionProcessing).toBe(false)
  })

  it('hideMenu emits hide event', () => {
    const wrapper = mount()
    wrapper.vm.hideMenu()
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('formData testUrl starts as empty string', () => {
    expect(mount().vm.formData.testUrl).toBe('')
  })
})
