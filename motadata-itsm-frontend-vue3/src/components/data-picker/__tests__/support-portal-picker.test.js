import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { getSupportPortalsApi } = vi.hoisted(() => ({ getSupportPortalsApi: vi.fn() }))

vi.mock('@/modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getSupportPortalsApi,
}))

import SupportPortalPicker from '../support-portal-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'unassignedValue', 'searchable', 'selectedEventName'],
  emits: ['change', 'update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}) =>
  shallowMount(SupportPortalPicker, {
    props,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (w) => w.findComponent(DropdownStub)

const portal = (over = {}) => ({
  name: 'Main',
  supportPortalUrl: 'HTTPS://Portal.Example',
  enabled: true,
  ...over,
})

describe('SupportPortalPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSupportPortalsApi.mockResolvedValue({ items: [] })
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named SupportPortalPicker and does not inherit attrs on the root', () => {
      expect(SupportPortalPicker.name).toBe('SupportPortalPicker')
      expect(SupportPortalPicker.inheritAttrs).toBe(false)
    })

    it('defaults searchable to true and forwards an explicit false', () => {
      expect(dropdownOf(factory()).props('searchable')).toBe(true)
      expect(dropdownOf(factory({ searchable: false })).props('searchable')).toBe(false)
    })

    it('forwards the model value down', () => {
      expect(dropdownOf(factory({ modelValue: 'a' })).props('modelValue')).toBe('a')
    })

    it('uses 0 as the unassigned value and configSelected as the selected event', () => {
      const d = dropdownOf(factory())
      expect(d.props('unassignedValue')).toBe(0)
      expect(d.props('selectedEventName')).toBe('configSelected')
    })
  })

  describe('loading portals on mount', () => {
    it('requests the support portals with no arguments', async () => {
      factory()
      await flushPromises()
      expect(getSupportPortalsApi).toHaveBeenCalledTimes(1)
      expect(getSupportPortalsApi.mock.calls[0]).toHaveLength(0)
    })

    it('starts with an empty option list', () => {
      expect(dropdownOf(factory()).props('options')).toEqual([])
    })

    it('keys each option on the lower-cased portal url and labels it with the name', async () => {
      getSupportPortalsApi.mockResolvedValue({ items: [portal()] })
      const wrapper = factory()
      await flushPromises()
      expect(dropdownOf(wrapper).props('options')).toEqual([
        { archived: false, key: 'https://portal.example', text: 'Main' },
      ])
    })

    it('marks a disabled portal as archived', async () => {
      getSupportPortalsApi.mockResolvedValue({
        items: [portal({ enabled: false, supportPortalUrl: 'a' })],
      })
      const wrapper = factory()
      await flushPromises()
      expect(dropdownOf(wrapper).props('options')[0].archived).toBe(true)
    })

    it('drops every field other than archived, key and text', async () => {
      getSupportPortalsApi.mockResolvedValue({
        items: [portal({ id: 9, extraneous: 'drop-me' })],
      })
      const wrapper = factory()
      await flushPromises()
      expect(Object.keys(dropdownOf(wrapper).props('options')[0]).sort()).toEqual([
        'archived',
        'key',
        'text',
      ])
    })
  })

  describe('pruning values that are no longer offered', () => {
    it('stays quiet when no model value is set', async () => {
      getSupportPortalsApi.mockResolvedValue({ items: [portal({ supportPortalUrl: 'a' })] })
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.emitted('change')).toBeUndefined()
    })

    it('stays quiet when the value is still offered', async () => {
      getSupportPortalsApi.mockResolvedValue({ items: [portal({ supportPortalUrl: 'a' })] })
      const wrapper = factory({ modelValue: 'a' })
      await flushPromises()
      expect(wrapper.emitted('change')).toBeUndefined()
    })

    it('emits change with an empty list when the only value is gone', async () => {
      getSupportPortalsApi.mockResolvedValue({ items: [portal({ supportPortalUrl: 'a' })] })
      const wrapper = factory({ modelValue: 'gone' })
      await flushPromises()
      expect(wrapper.emitted('change')[0]).toEqual([[]])
    })

    it('keeps the surviving entries of an array value', async () => {
      getSupportPortalsApi.mockResolvedValue({
        items: [portal({ supportPortalUrl: 'a' }), portal({ supportPortalUrl: 'b' })],
      })
      const wrapper = factory({ modelValue: ['a', 'gone', 'b'] })
      await flushPromises()
      expect(wrapper.emitted('change')[0]).toEqual([['a', 'b']])
    })

    it('stays quiet when every entry of an array value survives', async () => {
      getSupportPortalsApi.mockResolvedValue({
        items: [portal({ supportPortalUrl: 'a' }), portal({ supportPortalUrl: 'b' })],
      })
      const wrapper = factory({ modelValue: ['a', 'b'] })
      await flushPromises()
      expect(wrapper.emitted('change')).toBeUndefined()
    })

    it('prunes a value that differs only by case, since keys are lower-cased', async () => {
      getSupportPortalsApi.mockResolvedValue({ items: [portal({ supportPortalUrl: 'ABC' })] })
      const wrapper = factory({ modelValue: 'ABC' })
      await flushPromises()
      expect(wrapper.emitted('change')[0]).toEqual([[]])
    })

    it('emits change with an empty list when the portal list comes back empty', async () => {
      getSupportPortalsApi.mockResolvedValue({ items: [] })
      const wrapper = factory({ modelValue: 'a' })
      await flushPromises()
      expect(wrapper.emitted('change')[0]).toEqual([[]])
    })
  })

  describe('events forwarded from the dropdown', () => {
    it('re-emits change', async () => {
      const wrapper = factory()
      await flushPromises()
      dropdownOf(wrapper).vm.$emit('change', 'a')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')[0]).toEqual(['a'])
    })

    it('re-emits update:modelValue', async () => {
      const wrapper = factory()
      await flushPromises()
      dropdownOf(wrapper).vm.$emit('update:modelValue', 'b')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['b'])
    })
  })

  describe('api failure', () => {
    // No .catch on the mount request, so a rejection escapes unhandled.
    it('leaves the picker empty and mounted when the request rejects', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        getSupportPortalsApi.mockRejectedValue(new Error('boom'))
        const wrapper = factory({ modelValue: 'a' })
        await flushPromises()
        expect(wrapper.exists()).toBe(true)
        expect(dropdownOf(wrapper).props('options')).toEqual([])
        expect(wrapper.emitted('change')).toBeUndefined()
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })
})
