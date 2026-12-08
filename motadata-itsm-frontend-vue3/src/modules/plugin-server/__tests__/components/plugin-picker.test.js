import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/plugin-server/plugin-server-api', () => ({
  getPluginRegistersApi: vi.fn().mockResolvedValue({ items: [{ identifier: 'com.a', name: 'A' }] }),
  getPluginsApi: vi.fn().mockResolvedValue({ items: [{ identifier: 'com.b', name: 'B', text: 'B - com.b', key: 'com.b' }] }),
}))

vi.mock('@/data/plugin-server', () => ({
  transformAvailablePlugins: vi.fn((p) => ({
    ...p,
    text: `${p.name} - ${p.identifier}`,
    key: p.identifier,
  })),
}))

import PluginPicker from '../../components/plugin-picker.vue'
import { getPluginRegistersApi, getPluginsApi } from '@/modules/plugin-server/plugin-server-api'
import { transformAvailablePlugins } from '@/data/plugin-server'

const FlotoDropdownPickerWithProps = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'searchable'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker"></div>',
}

function mountPicker(props = {}) {
  return mount(PluginPicker, {
    props: {
      modelValue: props.modelValue,
      searchable: props.searchable ?? true,
      registeredPluginsOnly: props.registeredPluginsOnly ?? true,
    },
    global: {
      stubs: { FlotoDropdownPicker: FlotoDropdownPickerWithProps },
    },
  })
}

describe('PluginPicker (components/plugin-picker.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountPicker()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = mountPicker()
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
  })

  it('passes modelValue to FlotoDropdownPicker', () => {
    const wrapper = mountPicker({ modelValue: 'com.example' })
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('modelValue')).toBe('com.example')
  })

  it('passes searchable prop to FlotoDropdownPicker', () => {
    const wrapper = mountPicker({ searchable: false })
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('searchable')).toBe(false)
  })

  it('emits update:modelValue when FlotoDropdownPicker emits', async () => {
    const wrapper = mountPicker({ modelValue: undefined })
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:modelValue', 'com.test')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('com.test')
  })

  describe('onMounted — registeredPluginsOnly=true (default)', () => {
    it('calls getPluginRegistersApi with empty filter', async () => {
      mountPicker({ registeredPluginsOnly: true })
      await flushPromises()
      expect(getPluginRegistersApi).toHaveBeenCalledWith({})
    })

    it('does NOT call getPluginsApi when registeredPluginsOnly is true', async () => {
      mountPicker({ registeredPluginsOnly: true })
      await flushPromises()
      expect(getPluginsApi).not.toHaveBeenCalled()
    })

    it('transforms registered plugin items via transformAvailablePlugins', async () => {
      getPluginRegistersApi.mockResolvedValueOnce({
        items: [{ identifier: 'com.x', name: 'X' }],
      })
      mountPicker({ registeredPluginsOnly: true })
      await flushPromises()
      expect(transformAvailablePlugins).toHaveBeenCalledWith(
        { identifier: 'com.x', name: 'X' },
        expect.any(Number),
        expect.any(Array)
      )
    })

    it('populates dropdown options after API resolves', async () => {
      getPluginRegistersApi.mockResolvedValueOnce({
        items: [{ identifier: 'com.plug', name: 'Plug' }],
      })
      const wrapper = mountPicker({ registeredPluginsOnly: true })
      await flushPromises()
      const options = wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('options')
      expect(options.length).toBeGreaterThan(0)
    })
  })

  describe('onMounted — registeredPluginsOnly=false', () => {
    it('calls getPluginsApi when registeredPluginsOnly is false', async () => {
      mountPicker({ registeredPluginsOnly: false })
      await flushPromises()
      expect(getPluginsApi).toHaveBeenCalled()
    })

    it('does NOT call getPluginRegistersApi when registeredPluginsOnly is false', async () => {
      mountPicker({ registeredPluginsOnly: false })
      await flushPromises()
      expect(getPluginRegistersApi).not.toHaveBeenCalled()
    })

    it('uses items from getPluginsApi directly without transform', async () => {
      const pluginItems = [{ identifier: 'com.b', name: 'B', text: 'B - com.b', key: 'com.b' }]
      getPluginsApi.mockResolvedValueOnce({ items: pluginItems })
      const wrapper = mountPicker({ registeredPluginsOnly: false })
      await flushPromises()
      const options = wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('options')
      expect(options).toEqual(pluginItems)
    })
  })

  it('starts with empty options list before API resolves', () => {
    const wrapper = mountPicker()
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('options')).toEqual([])
  })
})
