import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { getQRCodeLabelTemplatesApi } = vi.hoisted(() => ({
  getQRCodeLabelTemplatesApi: vi.fn(),
}))

vi.mock('@/modules/asset-management/api/qr-code-label-template.api', () => ({
  getQRCodeLabelTemplatesApi,
}))

import QRCodeLabelTemplatePicker from '../qr-code-label-template-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'asInput', 'mandatory', 'unassignedValue', 'searchable'],
  emits: ['change', 'update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}) =>
  shallowMount(QRCodeLabelTemplatePicker, {
    props: { moduleName: 'asset', ...props },
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

describe('QRCodeLabelTemplatePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getQRCodeLabelTemplatesApi.mockResolvedValue({ items: [] })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named QRCodeLabelTemplatePicker', () => {
      expect(QRCodeLabelTemplatePicker.name).toBe('QRCodeLabelTemplatePicker')
    })

    it('renders a dropdown picker', () => {
      expect(factory().findComponent(DropdownStub).exists()).toBe(true)
    })
  })

  describe('props passed to the dropdown', () => {
    it('defaults asInput and searchable to true and mandatory to false', () => {
      const dropdown = factory().findComponent(DropdownStub)
      expect(dropdown.props('asInput')).toBe(true)
      expect(dropdown.props('searchable')).toBe(true)
      expect(dropdown.props('mandatory')).toBe(false)
    })

    it('forwards explicit asInput, searchable and mandatory values', () => {
      const dropdown = factory({
        asInput: false,
        searchable: false,
        mandatory: true,
      }).findComponent(DropdownStub)
      expect(dropdown.props('asInput')).toBe(false)
      expect(dropdown.props('searchable')).toBe(false)
      expect(dropdown.props('mandatory')).toBe(true)
    })

    it('forwards the model value down', () => {
      expect(factory({ modelValue: 4 }).findComponent(DropdownStub).props('modelValue')).toBe(4)
    })

    it('uses null as the unassigned value', () => {
      expect(factory().findComponent(DropdownStub).props('unassignedValue')).toBeNull()
    })
  })

  describe('loading templates on mount', () => {
    it('requests enabled templates for the given module', async () => {
      factory({ moduleName: 'cmdb' })
      await flushPromises()
      expect(getQRCodeLabelTemplatesApi).toHaveBeenCalledWith(
        { enabled: true },
        'cmdb',
        undefined,
        undefined
      )
    })

    it('maps each item to a text and key the dropdown understands', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({
        items: [{ id: 3, name: 'Small label' }],
      })
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.findComponent(DropdownStub).props('options')).toEqual([
        { id: 3, name: 'Small label', text: 'Small label', key: 3 },
      ])
    })

    it('starts with an empty option list before the request resolves', () => {
      expect(factory().findComponent(DropdownStub).props('options')).toEqual([])
    })

    it('leaves the option list empty when the api returns none', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.findComponent(DropdownStub).props('options')).toEqual([])
    })

    it('logs and swallows an api rejection without leaving options undefined', async () => {
      getQRCodeLabelTemplatesApi.mockRejectedValue(new Error('boom'))
      const wrapper = factory()
      await flushPromises()
      expect(console.error).toHaveBeenCalled()
      expect(wrapper.findComponent(DropdownStub).props('options')).toEqual([])
    })
  })

  describe('mandatory default selection', () => {
    it('selects the item flagged as default', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B', default: true },
        ],
      })
      const wrapper = factory({ mandatory: true })
      await flushPromises()
      expect(wrapper.emitted('change')[0]).toEqual([2])
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
    })

    it('falls back to the first item when none is flagged default', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({
        items: [
          { id: 7, name: 'A' },
          { id: 8, name: 'B' },
        ],
      })
      const wrapper = factory({ mandatory: true })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([7])
    })

    it('emits nothing when mandatory but the list is empty', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({ items: [] })
      const wrapper = factory({ mandatory: true })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('change')).toBeUndefined()
    })

    it('does not select a default when mandatory is false', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({
        items: [{ id: 1, name: 'A', default: true }],
      })
      const wrapper = factory({ mandatory: false })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('does not override an existing model value', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({
        items: [{ id: 1, name: 'A', default: true }],
      })
      const wrapper = factory({ mandatory: true, modelValue: 9 })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('still selects a default when the model value is 0, which reads as unset', async () => {
      getQRCodeLabelTemplatesApi.mockResolvedValue({ items: [{ id: 1, name: 'A' }] })
      const wrapper = factory({ mandatory: true, modelValue: 0 })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
    })
  })

  describe('events forwarded from the dropdown', () => {
    it('re-emits change', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.findComponent(DropdownStub).vm.$emit('change', 5)
      expect(wrapper.emitted('change')[0]).toEqual([5])
    })

    it('re-emits update:modelValue', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.findComponent(DropdownStub).vm.$emit('update:modelValue', 6)
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([6])
    })
  })
})
