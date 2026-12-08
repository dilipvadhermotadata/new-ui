/**
 * @testType Component
 * @covers src/modules/patch-management/views/system-health-settings.vue
 * @description Tests the SystemHealthSettings view including fetch of health settings on mount,
 * reactive form binding, and save via the updateSystemHealthSettingsApi.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  }),
}))
vi.mock('../../components/system-health-settings-item.vue', () => ({
  default: { name: 'SystemHealthSettingsItem', template: '<div />', props: ['settings'] },
}))

vi.mock('../../patch-management-api', () => ({
  getSystemHealthSettingsApi: vi.fn().mockResolvedValue({
    highlyVulnerableCriticalPatch: 10,
    vulnerableCriticalPatch: 5,
    onlyApprovedPatch: false,
  }),
  updateSystemHealthSettingsApi: vi.fn().mockResolvedValue({
    highlyVulnerableCriticalPatch: 15,
  }),
}))

import SystemHealthSettings from '../system-health-settings.vue'
import {
  getSystemHealthSettingsApi,
  updateSystemHealthSettingsApi,
} from '../../patch-management-api'

const stubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoForm: { template: '<form><slot /><slot name="submit" /></form>' },
  FlotoFormItem: { template: '<div><slot /></div>' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MDivider: { template: '<hr />' },
  MSwitch: { template: '<input type="checkbox" />' },
  MButton: { template: '<button><slot /></button>' },
}

describe('SystemHealthSettings View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(SystemHealthSettings, { global: { stubs } }).exists()).toBe(true)
  })

  it('fetches settings on created', () => {
    shallowMount(SystemHealthSettings, { global: { stubs } })
    expect(getSystemHealthSettingsApi).toHaveBeenCalled()
  })

  it('starts in non-editing mode', () => {
    const wrapper = shallowMount(SystemHealthSettings, { global: { stubs } })
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('cancelEditing sets isEditing to false', async () => {
    const wrapper = shallowMount(SystemHealthSettings, { global: { stubs } })
    wrapper.vm.isEditing = true
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('handleSubmit calls updateSystemHealthSettingsApi', async () => {
    const wrapper = shallowMount(SystemHealthSettings, { global: { stubs } })
    wrapper.vm.isEditing = true
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
    expect(updateSystemHealthSettingsApi).toHaveBeenCalled()
  })

  it('handleSubmit resolves and toggles processing back to false', async () => {
    const wrapper = shallowMount(SystemHealthSettings, { global: { stubs } })
    wrapper.vm.isEditing = true
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('renders form when editing', async () => {
    const wrapper = shallowMount(SystemHealthSettings, { global: { stubs } })
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.isEditing = true
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  describe('form interactions', () => {
    const namedStubs = {
      AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
      FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        props: ['modelValue'],
        emits: ['update:modelValue'],
        template: '<div><slot /></div>',
      },
      MSwitch: { name: 'MSwitch', emits: ['change'], template: '<i />' },
      MButton: { name: 'MButton', template: '<button><slot /></button>' },
    }
    const mountEditing = async () => {
      const wrapper = mount(SystemHealthSettings, { global: { stubs: namedStubs } })
      await flushPromises()
      wrapper.findComponent({ name: 'SystemHealthSettingsItem' }).vm.$emit('edit')
      await wrapper.vm.$nextTick()
      return wrapper
    }

    it('shows the item first and the form after its edit event', async () => {
      const wrapper = await mountEditing()
      expect(wrapper.findComponent({ name: 'FlotoForm' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'SystemHealthSettingsItem' }).exists()).toBe(false)
    })

    it('binds every severity field to formData', async () => {
      const wrapper = await mountEditing()
      const fields = {
        'highly-vulnerable-critical-severity': 'highlyVulnerableCriticalPatch',
        'highly-vulnerable-important-severity': 'highlyVulnerableImportantPatches',
        'highly-vulnerable-moderate-severity': 'highlyVulnerableModeratePatch',
        'highly-vulnerable-low-severity': 'highlyVulnerableLowPatch',
        'vulnerable-critical-severity': 'vulnerableCriticalPatch',
        'vulnerable-important-severity': 'vulnerableImportantPatches',
        'vulnerable-moderate-severity': 'vulnerableModeratePatch',
        'vulnerable-low-severity': 'vulnerableLowPatch',
      }
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      let n = 1
      for (const [id, key] of Object.entries(fields)) {
        items.find((i) => i.attributes('id') === id).vm.$emit('update:modelValue', n)
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.formData[key]).toBe(n)
        n += 1
      }
    })

    it('updates onlyApprovedPatch from the switch', async () => {
      const wrapper = await mountEditing()
      wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
      expect(wrapper.vm.formData.onlyApprovedPatch).toBe(true)
    })

    it('submits through the form, saves and returns to the read view', async () => {
      const wrapper = await mountEditing()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(updateSystemHealthSettingsApi).toHaveBeenCalledTimes(1)
      expect(wrapper.vm.settings.highlyVulnerableCriticalPatch).toBe(15)
      expect(wrapper.vm.isEditing).toBe(false)
      expect(wrapper.vm.processing).toBe(false)
    })

    it('cancel restores formData from the saved settings', async () => {
      const wrapper = await mountEditing()
      wrapper.vm.formData.highlyVulnerableCriticalPatch = 99
      const cancel = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'cancel-btn')
      cancel.vm.$emit('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.isEditing).toBe(false)
      expect(wrapper.vm.formData.highlyVulnerableCriticalPatch).toBe(10)
    })
  })
})
