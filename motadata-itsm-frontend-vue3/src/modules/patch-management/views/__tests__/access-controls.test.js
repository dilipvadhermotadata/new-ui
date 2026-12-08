/**
 * @testType Component
 * @covers src/modules/patch-management/views/access-controls.vue
 * @description Tests the AccessControls view including tab rendering, default tab selection,
 * and tab switching between bandwidth limit and relay server settings.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../../components/patch-settings/bandwidth-utilization.vue', () => ({
  default: { name: 'BandwidthUtilization', template: '<div class="bandwidth" />' },
}))
vi.mock('../../components/patch-settings/relay-server-settings.vue', () => ({
  default: { name: 'RelayServerSettings', template: '<div class="relay" />' },
}))

import AccessControls from '../access-controls.vue'

describe('AccessControls View', () => {
  const createWrapper = () => shallowMount(AccessControls)

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to bandwidth_limit_setting tab', () => {
    expect(createWrapper().vm.currentTab).toBe('bandwidth_limit_setting')
  })

  it('shows BandwidthUtilization when tab is bandwidth_limit_setting', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'BandwidthUtilization' }).exists()).toBe(true)
  })

  it('shows RelayServerSettings when tab is relay_server_settings', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'relay_server_settings'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'RelayServerSettings' }).exists()).toBe(true)
  })

  it('hides BandwidthUtilization when on relay tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'relay_server_settings'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'BandwidthUtilization' }).exists()).toBe(false)
  })
})
