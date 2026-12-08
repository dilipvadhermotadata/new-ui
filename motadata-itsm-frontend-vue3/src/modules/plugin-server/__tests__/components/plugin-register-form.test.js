import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

vi.mock('../../plugin-server-api', () => ({
  getPluginConfigurationApi: vi.fn().mockResolvedValue({ properties: [] }),
}))

vi.mock('../../components/plugin-picker.vue', () => ({
  default: {
    name: 'PluginPicker',
    props: ['modelValue', 'asInput', 'registeredPluginsOnly'],
    emits: ['update:modelValue', 'selected'],
    template: '<div class="stub-PluginPicker"></div>',
  },
}))

vi.mock('../../components/plugin-configuration.vue', () => ({
  default: {
    name: 'PluginConfiguration',
    props: ['modelValue', 'pluginConfig'],
    emits: ['update:modelValue'],
    template: '<div class="stub-PluginConfiguration"></div>',
  },
}))

import PluginRegisterForm from '../../components/plugin-register-form.vue'
import { getPluginConfigurationApi } from '../../plugin-server-api'

function mountForm(props = {}) {
  const formData = props.formData || { identifier: '', description: '', configuration: [] }
  const resetForm = props.resetForm || vi.fn()
  return mount(PluginRegisterForm, {
    props: { formData, resetForm },
  })
}

describe('PluginRegisterForm (components/plugin-register-form.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders PluginPicker', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'PluginPicker' }).exists()).toBe(true)
  })

  it('PluginPicker has registeredPluginsOnly=false', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'PluginPicker' }).props('registeredPluginsOnly')).toBe(false)
  })

  describe('identifier watcher (immediate)', () => {
    it('calls getPluginConfigurationApi when identifier is set on mount', async () => {
      mountForm({ formData: { identifier: 'com.example', description: '', configuration: [] } })
      await flushPromises()
      expect(getPluginConfigurationApi).toHaveBeenCalledWith('com.example')
    })

    it('does NOT call getPluginConfigurationApi when identifier is empty', async () => {
      mountForm({ formData: { identifier: '', description: '', configuration: [] } })
      await flushPromises()
      expect(getPluginConfigurationApi).not.toHaveBeenCalled()
    })

    it('does NOT call getPluginConfigurationApi when identifier is undefined', async () => {
      mountForm({ formData: { identifier: undefined, description: '', configuration: [] } })
      await flushPromises()
      expect(getPluginConfigurationApi).not.toHaveBeenCalled()
    })

    it('calls getPluginConfigurationApi when identifier changes to truthy value', async () => {
      const formData = { identifier: '', description: '', configuration: [] }
      const wrapper = mountForm({ formData })
      await flushPromises()
      expect(getPluginConfigurationApi).not.toHaveBeenCalled()

      await wrapper.setProps({ formData: { ...formData, identifier: 'com.new' } })
      await flushPromises()
      expect(getPluginConfigurationApi).toHaveBeenCalledWith('com.new')
    })

    it('does NOT call API again when identifier changes to falsy', async () => {
      const formData = { identifier: 'com.existing', description: '', configuration: [] }
      const wrapper = mountForm({ formData })
      await flushPromises()
      vi.clearAllMocks()

      await wrapper.setProps({ formData: { ...formData, identifier: '' } })
      await flushPromises()
      expect(getPluginConfigurationApi).not.toHaveBeenCalled()
    })
  })

  describe('PluginConfiguration rendering', () => {
    it('renders PluginConfiguration when identifier is set', () => {
      const wrapper = mountForm({
        formData: { identifier: 'com.example', description: '', configuration: [] },
      })
      expect(wrapper.findComponent({ name: 'PluginConfiguration' }).exists()).toBe(true)
    })

    it('does NOT render PluginConfiguration when identifier is empty', () => {
      const wrapper = mountForm({
        formData: { identifier: '', description: '', configuration: [] },
      })
      expect(wrapper.findComponent({ name: 'PluginConfiguration' }).exists()).toBe(false)
    })
  })

  describe('handleSelectedItem', () => {
    it('calls resetForm with updated name from selected item', async () => {
      const resetForm = vi.fn()
      const formData = { identifier: 'com.example', description: 'Desc', configuration: [] }
      const wrapper = mountForm({ formData, resetForm })

      const picker = wrapper.findComponent({ name: 'PluginPicker' })
      await picker.vm.$emit('selected', { name: 'My Plugin', identifier: 'com.example' })
      await flushPromises()

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'My Plugin' })
      )
    })

    it('preserves existing formData fields when calling resetForm', async () => {
      const resetForm = vi.fn()
      const formData = { identifier: 'com.x', description: 'Existing desc', configuration: [] }
      const wrapper = mountForm({ formData, resetForm })

      const picker = wrapper.findComponent({ name: 'PluginPicker' })
      await picker.vm.$emit('selected', { name: 'New Name' })
      await flushPromises()

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Existing desc' })
      )
    })
  })

  describe('PluginConfiguration update:modelValue handler', () => {
    it('updates formData.configuration when PluginConfiguration emits update:modelValue', async () => {
      const formData = { identifier: 'com.example', description: '', configuration: [] }
      const wrapper = mountForm({ formData })
      await flushPromises()

      const pluginCfg = wrapper.findComponent({ name: 'PluginConfiguration' })
      expect(pluginCfg.exists()).toBe(true)
      await pluginCfg.vm.$emit('update:modelValue', [{ key: 'host', value: 'localhost' }])

      expect(formData.configuration).toEqual([{ key: 'host', value: 'localhost' }])
    })
  })

  describe('v-model setters', () => {
    it('updates formData.identifier when PluginPicker emits update:modelValue', async () => {
      const formData = { identifier: '', description: '', configuration: [] }
      const wrapper = mountForm({ formData })

      const picker = wrapper.findComponent({ name: 'PluginPicker' })
      await picker.vm.$emit('update:modelValue', 'com.new-plugin')

      expect(formData.identifier).toBe('com.new-plugin')
    })

    it('updates formData.description when FlotoFormItem (description) emits update:modelValue', async () => {
      const formData = { identifier: 'com.x', description: '', configuration: [] }
      const wrapper = mountForm({ formData })

      // Second FlotoFormItem is the description field (v-model="formData.description")
      const descriptionItem = wrapper.findAllComponents({ name: 'FlotoFormItem' })[1]
      expect(descriptionItem).toBeDefined()
      await descriptionItem.vm.$emit('update:modelValue', 'New description text')

      expect(formData.description).toBe('New description text')
    })
  })
})
