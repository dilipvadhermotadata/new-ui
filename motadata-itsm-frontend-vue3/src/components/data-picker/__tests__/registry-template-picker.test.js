import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { registryTemplateSearchByApi } = vi.hoisted(() => ({
  registryTemplateSearchByApi: vi.fn(),
}))

vi.mock('@/modules/registry-template/registry-template-api', () => ({
  registryTemplateSearchByApi,
}))

import RegistryTemplatePicker from '../registry-template-picker.vue'

// Renders the no-data slot so its content can be asserted.
const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: [
    'modelValue',
    'searchFn',
    'disabled',
    'asInput',
    'multiple',
    'immediateSearch',
    'transformOptionsFn',
    'textOnly',
  ],
  emits: ['change', 'selected'],
  template: '<div class="stub-FlotoDropdownPicker"><slot name="no-data" /></div>',
}

const factory = (props = {}, attrs = {}) =>
  shallowMount(RegistryTemplatePicker, {
    props,
    attrs,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (wrapper) => wrapper.findComponent(DropdownStub)
const searchFnOf = (wrapper) => dropdownOf(wrapper).props('searchFn')

describe('RegistryTemplatePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    registryTemplateSearchByApi.mockResolvedValue({ items: [] })
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named RegistryTemplatePicker', () => {
      expect(RegistryTemplatePicker.name).toBe('RegistryTemplatePicker')
    })

    it('renders the type-to-search key in the no-data slot', () => {
      expect(factory().text()).toContain('type_to_search')
    })
  })

  describe('props passed to the dropdown', () => {
    it('defaults asInput to true and the rest of the flags to false', () => {
      const d = dropdownOf(factory())
      expect(d.props('asInput')).toBe(true)
      expect(d.props('disabled')).toBe(false)
      expect(d.props('textOnly')).toBe(false)
      expect(d.props('multiple')).toBe(false)
      expect(d.props('immediateSearch')).toBe(false)
    })

    it('forwards explicit flag values', () => {
      const d = dropdownOf(
        factory({
          asInput: false,
          disabled: true,
          textOnly: true,
          multiple: true,
          immediateSearch: true,
        })
      )
      expect(d.props('asInput')).toBe(false)
      expect(d.props('disabled')).toBe(true)
      expect(d.props('textOnly')).toBe(true)
      expect(d.props('multiple')).toBe(true)
      expect(d.props('immediateSearch')).toBe(true)
    })

    it('forwards the model value down', () => {
      expect(dropdownOf(factory({ modelValue: 3 })).props('modelValue')).toBe(3)
    })

    it('supplies a search function and a transform function', () => {
      const d = dropdownOf(factory())
      expect(typeof d.props('searchFn')).toBe('function')
      expect(typeof d.props('transformOptionsFn')).toBe('function')
    })
  })

  describe('transformOptionsFn', () => {
    it('maps name to text and id to key, keeping the other fields', () => {
      const transform = dropdownOf(factory()).props('transformOptionsFn')
      expect(transform({ items: [{ id: 1, name: 'Tpl', extra: true }] })).toEqual([
        { id: 1, name: 'Tpl', extra: true, text: 'Tpl', key: 1 },
      ])
    })

    it('returns an empty array for an empty item list', () => {
      const transform = dropdownOf(factory()).props('transformOptionsFn')
      expect(transform({ items: [] })).toEqual([])
    })
  })

  describe('searchFn — first call while a model value is set', () => {
    it('looks the selected ids up by id, including archived ones', async () => {
      const wrapper = factory({ modelValue: 5 })
      await searchFnOf(wrapper)('', [])
      expect(registryTemplateSearchByApi).toHaveBeenCalledWith({ ids: [5] }, 1, 0, {
        archived: true,
      })
    })

    it('wraps an array model value without re-wrapping it', async () => {
      const wrapper = factory({ modelValue: [5, 6] })
      await searchFnOf(wrapper)('', [])
      expect(registryTemplateSearchByApi.mock.calls[0][0]).toEqual({ ids: [5, 6] })
      expect(registryTemplateSearchByApi.mock.calls[0][1]).toBe(2)
    })

    it('falls back to a page size of 10 when every id is excluded', async () => {
      const wrapper = factory({ modelValue: 5 }, { 'additional-options': [{ key: 5 }] })
      await searchFnOf(wrapper)('', [])
      expect(registryTemplateSearchByApi).toHaveBeenCalledWith({ ids: [] }, 10, 0, {
        archived: true,
      })
    })

    it('returns the api payload unchanged', async () => {
      registryTemplateSearchByApi.mockResolvedValue({ items: [{ id: 5 }], total: 1 })
      const wrapper = factory({ modelValue: 5 })
      await expect(searchFnOf(wrapper)('', [])).resolves.toEqual({
        items: [{ id: 5 }],
        total: 1,
      })
    })

    it('switches to a name search on the second call', async () => {
      registryTemplateSearchByApi.mockResolvedValue({ items: [] })
      const wrapper = factory({ modelValue: 5 })
      const search = searchFnOf(wrapper)
      await search('', [])
      await search('abc', [])
      expect(registryTemplateSearchByApi).toHaveBeenCalledTimes(2)
      expect(registryTemplateSearchByApi.mock.calls[1][0]).toEqual({
        name: 'abc',
        selectedName: [],
      })
    })
  })

  describe('searchFn — name search', () => {
    it('searches by name with a page size of 100 by default', async () => {
      const wrapper = factory()
      await searchFnOf(wrapper)('win', [])
      expect(registryTemplateSearchByApi).toHaveBeenCalledWith(
        { name: 'win', selectedName: [] },
        100,
        0
      )
    })

    it('omits the page size when immediateSearch is on', async () => {
      const wrapper = factory({ immediateSearch: true })
      await searchFnOf(wrapper)('win', [])
      expect(registryTemplateSearchByApi).toHaveBeenCalledWith(
        { name: 'win', selectedName: [] },
        undefined,
        0
      )
    })

    it('passes the already-selected item texts as selectedName', async () => {
      const wrapper = factory()
      await searchFnOf(wrapper)('win', [{ text: 'Alpha' }, { text: 'Beta' }])
      expect(registryTemplateSearchByApi.mock.calls[0][0].selectedName).toEqual(['Alpha', 'Beta'])
    })

    it('drops selected names that are already offered as additional options', async () => {
      const wrapper = factory({}, { 'additional-options': [{ text: 'Alpha' }] })
      await searchFnOf(wrapper)('win', [{ text: 'Alpha' }, { text: 'Beta' }])
      expect(registryTemplateSearchByApi.mock.calls[0][0].selectedName).toEqual(['Beta'])
    })

    it('reads an additional option label from text, name or label', async () => {
      const wrapper = factory({}, { 'additional-options': [{ name: 'Alpha' }, { label: 'Beta' }] })
      await searchFnOf(wrapper)('win', [{ text: 'Alpha' }, { text: 'Beta' }, { text: 'Gamma' }])
      expect(registryTemplateSearchByApi.mock.calls[0][0].selectedName).toEqual(['Gamma'])
    })

    it('returns the api items when nothing was previously selected', async () => {
      registryTemplateSearchByApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
      const wrapper = factory()
      await expect(searchFnOf(wrapper)('win', [])).resolves.toEqual({
        items: [{ id: 1 }, { id: 2 }],
      })
    })

    it('appends previously selected options and de-duplicates by id', async () => {
      const wrapper = factory({ modelValue: 1 })
      const search = searchFnOf(wrapper)
      registryTemplateSearchByApi.mockResolvedValue({ items: [{ id: 1, name: 'kept' }] })
      await search('', [])
      registryTemplateSearchByApi.mockResolvedValue({
        items: [
          { id: 1, name: 'duplicate' },
          { id: 2, name: 'new' },
        ],
      })
      const result = await search('win', [])
      expect(result.items).toHaveLength(2)
      expect(result.items.map((i) => i.id)).toEqual([2, 1])
      expect(result.items.find((i) => i.id === 1).name).toBe('kept')
    })

    it('propagates a rejection', async () => {
      registryTemplateSearchByApi.mockRejectedValue(new Error('search failed'))
      const wrapper = factory()
      await expect(searchFnOf(wrapper)('win', [])).rejects.toThrow('search failed')
    })
  })

  describe('events', () => {
    it('re-emits change and update:modelValue when the dropdown changes', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('change', 4)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')[0]).toEqual([4])
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([4])
    })

    it('coerces a cleared value to 0', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('change', undefined)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')[0]).toEqual([0])
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
    })

    it('coerces null and empty string to 0 as well', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('change', null)
      dropdownOf(wrapper).vm.$emit('change', '')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')[0]).toEqual([0])
      expect(wrapper.emitted('change')[1]).toEqual([0])
    })

    it('re-emits selected with the payload untouched', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('selected', { id: 2, name: 'Tpl' })
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('selected')[0]).toEqual([{ id: 2, name: 'Tpl' }])
    })
  })
})
