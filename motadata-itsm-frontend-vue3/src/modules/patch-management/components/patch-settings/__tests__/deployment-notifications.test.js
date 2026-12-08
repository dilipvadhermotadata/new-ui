/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/deployment-notifications.vue
 * @description Tests rendering, API data loading, time-interval prop binding, and save/update behavior for the DeploymentNotifications component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises as fp } from '@vue/test-utils'
import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

vi.mock('@modules/patch-management/patch-management-api', () => ({
  getDeploymentNotificationApi: vi.fn().mockResolvedValue({
    timeInterval: 4,
    nextRunTime: 1640000000000,
  }),
  updateDeploymentNotificationApi: vi.fn().mockResolvedValue({
    timeInterval: 6,
    nextRunTime: 1640100000000,
  }),
}))

import DeploymentNotifications from '../deployment-notifications.vue'
import { getDeploymentNotificationApi, updateDeploymentNotificationApi } from '@modules/patch-management/patch-management-api'

describe('DeploymentNotifications Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(DeploymentNotifications).exists()).toBe(true)
  })

  it('fetches notification data on created', () => {
    shallowMount(DeploymentNotifications)
    expect(getDeploymentNotificationApi).toHaveBeenCalled()
  })

  it('sets loading to false after fetch', async () => {
    const wrapper = shallowMount(DeploymentNotifications)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('calls update API on submit', async () => {
    const wrapper = shallowMount(DeploymentNotifications)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(updateDeploymentNotificationApi).toHaveBeenCalled()
  })

  it('sets processing during submit', () => {
    const wrapper = shallowMount(DeploymentNotifications)
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handleSubmit resets processing after completion', async () => {
    const wrapper = shallowMount(DeploymentNotifications)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit updates formData from API response', async () => {
    const wrapper = shallowMount(DeploymentNotifications)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    await wrapper.vm.handleSubmit()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.timeInterval).toBe(6)
  })

  it('formatDateTime renders via datetime filter', async () => {
    const wrapper = shallowMount(DeploymentNotifications)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formatDateTime(1640000000000)).toBe('formatted-1640000000000')
  })

  describe('template binding keys', () => {
    it('binds formData.timeInterval to MInputNumber', async () => {
      const wrapper = mount(DeploymentNotifications, {
        global: {
          stubs: {
            MInputNumber: bindingStubComponent('MInputNumber', ['value']),
          },
        },
      })
      await fp()
      expectBound(wrapper, 'MInputNumber', 'value', 4)
    })
  })
})
