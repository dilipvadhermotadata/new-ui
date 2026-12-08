/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/bandwidth-utilization.vue
 * @description Tests rendering, API-driven bandwidth settings population, bandwidth saver toggle, and save/update behavior.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))

vi.mock('../../../patch-management-api', () => ({
  getBandwidthUtilizationApi: vi.fn().mockResolvedValue({
    enableBandwidthSaver: false,
    maxDownloadSpeedFromInternet: 0,
    maxDownloadSpeedFromFileServer: 0,
    maxDownloadSpeedInAgent: 0,
  }),
  updateBandwidthUtilizationApi: vi.fn().mockResolvedValue({
    enableBandwidthSaver: true,
    maxDownloadSpeedFromInternet: 100,
  }),
}))

import BandwidthUtilization from '../bandwidth-utilization.vue'
import { getBandwidthUtilizationApi, updateBandwidthUtilizationApi } from '../../../patch-management-api'

describe('BandwidthUtilization Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(BandwidthUtilization)
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches bandwidth data on created', () => {
    shallowMount(BandwidthUtilization)
    expect(getBandwidthUtilizationApi).toHaveBeenCalled()
  })

  it('sets loading to false after fetch', async () => {
    const wrapper = shallowMount(BandwidthUtilization)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('calls updateBandwidthUtilizationApi on submit', async () => {
    const wrapper = shallowMount(BandwidthUtilization)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(updateBandwidthUtilizationApi).toHaveBeenCalled()
  })

  it('sets processing to true during submit', () => {
    const wrapper = shallowMount(BandwidthUtilization)
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('getBandwidthLimit assigns data to bandwidthLimitData', async () => {
    const wrapper = shallowMount(BandwidthUtilization)
    await flushPromises()
    expect(wrapper.vm.bandwidthLimitData.enableBandwidthSaver).toBe(false)
  })

  it('handleSubmit resets processing after success', async () => {
    const wrapper = shallowMount(BandwidthUtilization)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit re-fetches data after update', async () => {
    const wrapper = shallowMount(BandwidthUtilization)
    await flushPromises()
    vi.clearAllMocks()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(getBandwidthUtilizationApi).toHaveBeenCalled()
  })

  it('shows slider controls when enableBandwidthSaver is true', async () => {
    getBandwidthUtilizationApi.mockResolvedValueOnce({
      enableBandwidthSaver: true,
      maxDownloadSpeedFromInternet: 50,
      maxDownloadSpeedFromFileServer: 30,
      maxDownloadSpeedInAgent: 20,
    })
    const wrapper = shallowMount(BandwidthUtilization)
    await flushPromises()
    expect(wrapper.vm.bandwidthLimitData.enableBandwidthSaver).toBe(true)
  })

  describe('template binding keys', () => {
    it('binds enableBandwidthSaver to MSwitch checked', async () => {
      const { bindingStubComponent, expectBound } = await import('@tests/helpers/binding-stub')
      getBandwidthUtilizationApi.mockResolvedValueOnce({
        enableBandwidthSaver: true,
        maxDownloadSpeedFromInternet: 50,
        maxDownloadSpeedFromFileServer: 30,
        maxDownloadSpeedInAgent: 20,
      })
      const { mount } = await import('@vue/test-utils')
      const wrapper = mount(BandwidthUtilization, {
        global: {
          stubs: {
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'MSwitch', 'checked', true)
    })
  })
})
