import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../config', () => ({
  default: {
    name: 'chat-manager',
    translationKey: 'chat-manager-module',
    routePrefix: 'chat-manager',
    routeNamePrefix: 'chat-manager',
    directRoutesAvailable: true,
  },
}))

import MainView from '../main.vue'

describe('views/main.vue (ChatManagerContainer)', () => {
  const mountComponent = () =>
    shallowMount(MainView, {
      global: {
        stubs: {
          RouterView: { template: '<div class="router-view-stub" />' },
        },
      },
    })

  describe('component identity', () => {
    it('renders without errors', () => {
      const wrapper = mountComponent()
      expect(wrapper.exists()).toBe(true)
    })

    it('has the component name ChatManagerContainer', () => {
      expect(MainView.name || MainView.__name).toBe('ChatManagerContainer')
    })
  })

  describe('template structure', () => {
    it('renders FlotoModule wrapper', () => {
      const wrapper = mountComponent()
      expect(
        wrapper.find('.stub-FlotoModule').exists() ||
          wrapper.findComponent({ name: 'FlotoModule' }).exists()
      ).toBe(true)
    })

    it('renders router-view inside FlotoModule', () => {
      const wrapper = mountComponent()
      const html = wrapper.html()
      expect(
        html.includes('router-view-stub') ||
          wrapper.find('.router-view-stub').exists() ||
          wrapper.find('.stub-RouterView').exists()
      ).toBe(true)
    })

    it('contains exactly one FlotoModule wrapper', () => {
      const wrapper = mountComponent()
      const stubs = wrapper.findAll('.stub-FlotoModule')
      expect(stubs.length).toBe(1)
    })
  })

  describe('lifecycle', () => {
    it('mounts without throwing', async () => {
      const wrapper = mountComponent()
      // onMounted is commented out but no error should be thrown
      expect(wrapper.exists()).toBe(true)
    })
  })
})
