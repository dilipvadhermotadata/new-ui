import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ tc: (k) => k })),
}))
vi.mock('../app-configuration-list.vue', () => ({
  default: { name: 'AppConfigurationList', template: '<div />' },
}))
vi.mock('../app-integration-list.vue', () => ({
  default: { name: 'AppIntegrationList', template: '<div />' },
}))

import AppIntegrationContainer from '../app-integration-container.vue'

describe('AppIntegrationContainer', () => {
  it('renders without errors', () => {
    expect(shallowMount(AppIntegrationContainer).exists()).toBe(true)
  })

  it('starts with system tab active', () => {
    const wrapper = shallowMount(AppIntegrationContainer)
    expect(wrapper.vm.$.setupState.currentTab).toBe('system')
  })

  it('shows AppConfigurationList when currentTab is system', () => {
    const wrapper = shallowMount(AppIntegrationContainer)
    expect(wrapper.html()).toContain('app-configuration-list-stub')
  })

  it('shows AppIntegrationList when currentTab is custom', async () => {
    const wrapper = shallowMount(AppIntegrationContainer)
    wrapper.vm.$.setupState.currentTab = 'custom'
    await wrapper.vm.$nextTick()
    expect(wrapper.html()).toContain('app-integration-list-stub')
  })
  describe('v-model bindings', () => {
    it('MTab: update:activeKey writes currentTab and swaps the rendered list', async () => {
      const wrapper = shallowMount(AppIntegrationContainer)
      expect(wrapper.vm.$.setupState.currentTab).toBe('system')
      await wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'custom')
      expect(wrapper.vm.$.setupState.currentTab).toBe('custom')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'AppIntegrationList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'AppConfigurationList' }).exists()).toBe(false)
    })
  })
})
