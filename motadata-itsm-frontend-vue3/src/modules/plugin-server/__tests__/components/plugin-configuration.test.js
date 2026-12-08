import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../components/configuration-control.vue', () => ({
  default: {
    name: 'ConfigurationControl',
    props: ['modelValue', 'field'],
    emits: ['update:modelValue'],
    template: '<div class="stub-ConfigurationControl" :data-field="field && field.name"></div>',
  },
}))

import PluginConfiguration from '../../components/plugin-configuration.vue'

function mountConfig(props = {}) {
  return mount(PluginConfiguration, {
    props: {
      pluginConfig: props.pluginConfig || {},
      modelValue: props.modelValue || [],
    },
  })
}

describe('PluginConfiguration (components/plugin-configuration.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountConfig()
    expect(wrapper.exists()).toBe(true)
  })

  describe('fields computed', () => {
    it('returns empty array when pluginConfig has no properties', () => {
      const wrapper = mountConfig({ pluginConfig: {} })
      expect(wrapper.findAllComponents({ name: 'ConfigurationControl' })).toHaveLength(0)
    })

    it('filters pluginConfig.properties to only those with fieldType defined', () => {
      const wrapper = mountConfig({
        pluginConfig: {
          properties: [
            { name: 'host', fieldType: 'text' },
            { name: 'noType' },
            { name: 'port', fieldType: 'text' },
          ],
        },
        modelValue: [{ key: 'host', value: '' }, { key: 'port', value: '' }],
      })
      const controls = wrapper.findAllComponents({ name: 'ConfigurationControl' })
      expect(controls).toHaveLength(2)
    })

    it('excludes properties where fieldType is falsy', () => {
      const wrapper = mountConfig({
        pluginConfig: {
          properties: [
            { name: 'hidden', fieldType: '' },
            { name: 'active', fieldType: 'text' },
          ],
        },
        modelValue: [{ key: 'active', value: '' }],
      })
      expect(wrapper.findAllComponents({ name: 'ConfigurationControl' })).toHaveLength(1)
    })
  })

  describe('configuration writable computed (setter)', () => {
    it('emits update:modelValue with new config merged in', async () => {
      const wrapper = mountConfig({
        pluginConfig: { properties: [{ name: 'host', fieldType: 'text' }] },
        modelValue: [{ key: 'host', value: 'old' }],
      })
      const control = wrapper.findComponent({ name: 'ConfigurationControl' })
      await control.vm.$emit('update:modelValue', { key: 'host', value: 'new' })
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual(expect.arrayContaining([{ key: 'host', value: 'new' }]))
    })

    it('deduplicates by key using UniqBy', async () => {
      const wrapper = mountConfig({
        pluginConfig: { properties: [{ name: 'host', fieldType: 'text' }] },
        modelValue: [
          { key: 'host', value: 'old' },
          { key: 'port', value: '8080' },
        ],
      })
      const control = wrapper.findComponent({ name: 'ConfigurationControl' })
      await control.vm.$emit('update:modelValue', { key: 'host', value: 'newhost' })
      const result = wrapper.emitted('update:modelValue')[0][0]
      const hostEntries = result.filter((e) => e.key === 'host')
      expect(hostEntries).toHaveLength(1)
      expect(hostEntries[0].value).toBe('newhost')
    })
  })

  describe('watch on fields (initialise defaults)', () => {
    it('emits default values from fields when modelValue is empty', () => {
      const wrapper = mountConfig({
        pluginConfig: {
          properties: [
            { name: 'host', fieldType: 'text', defaultValue: 'localhost' },
            { name: 'port', fieldType: 'text', defaultValue: '8080' },
          ],
        },
        modelValue: [],
      })
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual([
        { key: 'host', value: 'localhost' },
        { key: 'port', value: '8080' },
      ])
    })

    it('does NOT emit defaults when modelValue already has entries', () => {
      const wrapper = mountConfig({
        pluginConfig: {
          properties: [{ name: 'host', fieldType: 'text', defaultValue: 'localhost' }],
        },
        modelValue: [{ key: 'host', value: 'custom' }],
      })
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('emits empty array when pluginConfig has no properties (watch still fires, maps zero fields)', () => {
      const wrapper = mountConfig({ pluginConfig: {}, modelValue: [] })
      const emitted = wrapper.emitted('update:modelValue')
      // Watch fires immediately: fields=[].map(...)=[] so emit([]) still happens
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual([])
    })
  })

  describe('configuration getter', () => {
    it('passes modelValue array to each ConfigurationControl', () => {
      const modelValue = [{ key: 'host', value: 'localhost' }]
      const wrapper = mountConfig({
        pluginConfig: { properties: [{ name: 'host', fieldType: 'text' }] },
        modelValue,
      })
      const control = wrapper.findComponent({ name: 'ConfigurationControl' })
      expect(control.props('modelValue')).toEqual(modelValue)
    })
  })

  describe('null modelValue edge cases (|| [] fallback)', () => {
    it('passes empty array to ConfigurationControl when modelValue is null (getter || [] fallback)', () => {
      const wrapper = mount(PluginConfiguration, {
        props: {
          pluginConfig: { properties: [{ name: 'host', fieldType: 'text' }] },
          modelValue: null,
        },
      })
      const control = wrapper.findComponent({ name: 'ConfigurationControl' })
      expect(control.props('modelValue')).toEqual([])
    })

    it('emits defaults when modelValue is null (watch || [] fallback makes .length === 0 truthy)', () => {
      const wrapper = mount(PluginConfiguration, {
        props: {
          pluginConfig: {
            properties: [{ name: 'host', fieldType: 'text', defaultValue: 'localhost' }],
          },
          modelValue: null,
        },
      })
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual([{ key: 'host', value: 'localhost' }])
    })

    it('setter handles null modelValue by treating it as empty array', async () => {
      const wrapper = mount(PluginConfiguration, {
        props: {
          pluginConfig: { properties: [{ name: 'host', fieldType: 'text' }] },
          modelValue: null,
        },
      })
      const control = wrapper.findComponent({ name: 'ConfigurationControl' })
      await control.vm.$emit('update:modelValue', { key: 'host', value: 'newval' })
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      const lastEmit = emitted[emitted.length - 1][0]
      expect(lastEmit).toEqual(expect.arrayContaining([{ key: 'host', value: 'newval' }]))
    })
  })
})
