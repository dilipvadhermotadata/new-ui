/**
 * @testType Component
 * @covers src/modules/patch-management/components/red-hat-patch-settings/server-settings.vue
 * @description Tests data loading, form submission, fetchNow action, and agent options population for the Red Hat ServerSettings component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  }),
}))
vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))
vi.mock('../server-settings-form.vue', () => ({
  default: { name: 'ServerSettingsForm', template: '<div />', props: ['formData'] },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('../../../api/red-hat-patch-settings-api', () => ({
  getServerSettingsApi: vi.fn().mockResolvedValue({ url: 'http://test', userName: 'admin' }),
  updateServerSettingsApi: vi.fn().mockResolvedValue({ url: 'http://updated' }),
  fetchNowApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('../../../api/agent-nomination-api', () => ({
  getAgentsApi: vi.fn().mockResolvedValue([{ text: 'Agent1', key: 1 }]),
}))

import ServerSettings from '../server-settings.vue'
import {
  getServerSettingsApi,
  updateServerSettingsApi,
  fetchNowApi,
} from '../../../api/red-hat-patch-settings-api'

describe('ServerSettings Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(ServerSettings).exists()).toBe(true)
  })

  it('fetches server settings on created', () => {
    shallowMount(ServerSettings)
    expect(getServerSettingsApi).toHaveBeenCalled()
  })

  it('fetchNow calls the API', () => {
    const wrapper = shallowMount(ServerSettings)
    wrapper.vm.fetchNow()
    expect(fetchNowApi).toHaveBeenCalled()
  })

  it('cancelAction hides drawer and reverts form', async () => {
    const wrapper = shallowMount(ServerSettings)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleServerSettings calls updateServerSettingsApi', async () => {
    const wrapper = shallowMount(ServerSettings)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleServerSettings()
    expect(wrapper.vm.processing).toBe(true)
    expect(updateServerSettingsApi).toHaveBeenCalled()
  })

  describe('template interactions', () => {
    const submitSpy = vi.fn()
    const hideSpy = vi.fn()
    const stubs = {
      MTooltip: {
        name: 'MTooltip',
        setup:
          (_, { slots }) =>
          () =>
            h('span', [slots.trigger?.(), slots.default?.()]),
      },
      FlotoDrawerForm: {
        name: 'FlotoDrawerForm',
        props: ['open'],
        emits: ['cancel', 'submit'],
        setup:
          (_, { slots }) =>
          () =>
            h('div', [
              slots.header?.(),
              slots.default?.(),
              slots.actions?.({ submit: submitSpy, hide: hideSpy }),
            ]),
      },
    }
    const mountFull = async () => {
      const wrapper = mount(ServerSettings, { global: { stubs } })
      await flushPromises()
      return wrapper
    }

    it('renders fetched settings with fallbacks and the agent name', async () => {
      const wrapper = await mountFull()
      expect(wrapper.text()).toContain('http://test')
      expect(wrapper.text()).toContain('admin')
      expect(wrapper.text()).toContain('No')
      expect(wrapper.text()).toContain('---')
      expect(wrapper.text()).toContain('edit_red_hat_satellite_server_settings')
    })

    it('opens the drawer 400ms after the edit link is clicked', async () => {
      vi.useFakeTimers()
      try {
        const wrapper = await mountFull()
        await wrapper.find('a.text-neutral').trigger('click')
        expect(wrapper.vm.isDrawerOpen).toBe(false)
        vi.advanceTimersByTime(400)
        expect(wrapper.vm.isDrawerOpen).toBe(true)
      } finally {
        vi.useRealTimers()
      }
    })

    it('fetch now button triggers the fetch API', async () => {
      const wrapper = await mountFull()
      const btn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'test-connection-btn')
      btn.vm.$emit('click')
      expect(fetchNowApi).toHaveBeenCalledTimes(1)
    })

    it('save and cancel buttons call the drawer submit and hide', async () => {
      const wrapper = await mountFull()
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      buttons.find((b) => b.attributes('id') === 'save-btn').vm.$emit('click')
      buttons.find((b) => b.attributes('id') === 'cancel-btn').vm.$emit('click')
      expect(submitSpy).toHaveBeenCalledTimes(1)
      expect(hideSpy).toHaveBeenCalledTimes(1)
    })

    it('submit saves, merges the response and closes the drawer', async () => {
      const wrapper = await mountFull()
      wrapper.vm.isDrawerOpen = true
      wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await flushPromises()
      expect(updateServerSettingsApi).toHaveBeenCalled()
      expect(wrapper.vm.serverSettings.url).toBe('http://updated')
      expect(wrapper.vm.isDrawerOpen).toBe(false)
      expect(wrapper.vm.processing).toBe(false)
    })

    it('cancel restores the form from saved settings', async () => {
      const wrapper = await mountFull()
      wrapper.vm.formData.url = 'changed'
      wrapper.vm.isDrawerOpen = true
      wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
      expect(wrapper.vm.isDrawerOpen).toBe(false)
      expect(wrapper.vm.formData.url).toBe('http://test')
    })
  })
})
