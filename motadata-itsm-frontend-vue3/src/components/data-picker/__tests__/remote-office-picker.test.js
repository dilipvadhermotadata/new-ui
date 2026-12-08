import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { loadRemoteOfficePage, resolveRemoteOffices, searchRemoteOffices } = vi.hoisted(() => ({
  loadRemoteOfficePage: vi.fn(),
  resolveRemoteOffices: vi.fn(),
  searchRemoteOffices: vi.fn(),
}))

vi.mock('@/state/remote-office/helpers', () => ({
  useRemoteOfficeMethods: () => ({
    loadRemoteOfficePage,
    resolveRemoteOffices,
    searchRemoteOffices,
  }),
}))

import RemoteOfficePicker from '../remote-office-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: [
    'modelValue',
    'searchFn',
    'disabled',
    'asInput',
    'placeholder',
    'immediateSearch',
    'transformOptionsFn',
    'textOnly',
  ],
  emits: ['update:model-value', 'selected'],
  template: '<div class="stub-FlotoDropdownPicker"><slot name="no-data" /></div>',
}

const factory = (props = {}, attrs = {}, slots = {}) =>
  shallowMount(RemoteOfficePicker, {
    props,
    attrs,
    slots,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (w) => w.findComponent(DropdownStub)
const searchFnOf = (w) => dropdownOf(w).props('searchFn')

describe('RemoteOfficePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    loadRemoteOfficePage.mockResolvedValue([])
    resolveRemoteOffices.mockResolvedValue([])
    searchRemoteOffices.mockResolvedValue({ items: [] })
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named RemoteOfficePicker and does not inherit attrs on the root', () => {
      expect(RemoteOfficePicker.name).toBe('RemoteOfficePicker')
      expect(RemoteOfficePicker.inheritAttrs).toBe(false)
    })

    it('renders the type-to-search key in the no-data slot', () => {
      expect(factory().text()).toContain('type_to_search')
    })

    it('exposes a trigger slot to the caller', () => {
      const wrapper = shallowMount(RemoteOfficePicker, {
        slots: { trigger: '<span class="my-trigger" />' },
        global: {
          stubs: {
            FlotoDropdownPicker: {
              ...DropdownStub,
              template: '<div><slot name="trigger" /></div>',
            },
          },
        },
      })
      expect(wrapper.find('.my-trigger').exists()).toBe(true)
    })
  })

  describe('props passed to the dropdown', () => {
    it('defaults asInput to true and the other flags to false', () => {
      const d = dropdownOf(factory())
      expect(d.props('asInput')).toBe(true)
      expect(d.props('disabled')).toBe(false)
      expect(d.props('textOnly')).toBe(false)
      expect(d.props('immediateSearch')).toBe(false)
    })

    it('forwards explicit flags, placeholder and model value', () => {
      const d = dropdownOf(
        factory({
          asInput: false,
          disabled: true,
          textOnly: true,
          immediateSearch: true,
          placeholder: 'pick',
          modelValue: 3,
        })
      )
      expect(d.props('asInput')).toBe(false)
      expect(d.props('disabled')).toBe(true)
      expect(d.props('textOnly')).toBe(true)
      expect(d.props('immediateSearch')).toBe(true)
      expect(d.props('placeholder')).toBe('pick')
      expect(d.props('modelValue')).toBe(3)
    })
  })

  describe('transformOptionsFn', () => {
    it('maps name to text and id to key, keeping the other fields', () => {
      const transform = dropdownOf(factory()).props('transformOptionsFn')
      expect(transform({ items: [{ id: 1, name: 'HQ', region: 'eu' }] })).toEqual([
        { id: 1, name: 'HQ', region: 'eu', text: 'HQ', key: 1 },
      ])
    })

    it('returns an empty array for an empty item list', () => {
      expect(dropdownOf(factory()).props('transformOptionsFn')({ items: [] })).toEqual([])
    })
  })

  describe('searchFn — first call while a model value is set', () => {
    it('resolves the selected ids through the store', async () => {
      await searchFnOf(factory({ modelValue: 5 }))('', [])
      expect(resolveRemoteOffices).toHaveBeenCalledWith([5])
    })

    it('keeps an array model value as-is', async () => {
      await searchFnOf(factory({ modelValue: [5, 6, 7] }))('', [])
      expect(resolveRemoteOffices).toHaveBeenCalledWith([5, 6, 7])
    })

    it('treats an empty array as no value and lists the page', async () => {
      loadRemoteOfficePage.mockResolvedValue([{ id: 1 }])
      const result = await searchFnOf(factory({ modelValue: [] }))('', [])
      expect(resolveRemoteOffices).not.toHaveBeenCalled()
      expect(result).toEqual({ items: [{ id: 1 }] })
    })

    it('puts resolved rows first and drops them from the page', async () => {
      resolveRemoteOffices.mockResolvedValue([{ id: 5 }])
      loadRemoteOfficePage.mockResolvedValue([{ id: 1 }, { id: 5 }])
      const result = await searchFnOf(factory({ modelValue: 5 }))('', [])
      expect(result).toEqual({ items: [{ id: 5 }, { id: 1 }] })
    })

    it('resolves only once; the trailing mount call is answered from the resolved rows', async () => {
      resolveRemoteOffices.mockResolvedValue([{ id: 5, name: 'HQ' }])
      const search = searchFnOf(factory({ modelValue: 5 }))
      await search('', [])
      const result = await search('', [{ text: 'HQ' }])
      expect(resolveRemoteOffices).toHaveBeenCalledTimes(1)
      expect(loadRemoteOfficePage).toHaveBeenCalledTimes(1)
      expect(result).toEqual({ items: [{ id: 5, name: 'HQ' }] })
    })

    it('returns no items when the store rejects', async () => {
      resolveRemoteOffices.mockRejectedValue(new Error('boom'))
      await expect(searchFnOf(factory({ modelValue: 5 }))('', [])).resolves.toEqual({ items: [] })
    })
  })

  describe('searchFn — name search', () => {
    it('searches by name with a page size of 10 by default', async () => {
      await searchFnOf(factory())('hq', [])
      expect(searchRemoteOffices).toHaveBeenCalledWith({ name: 'hq', selectedName: [] }, 10)
    })

    it('uses a page size of 100 when immediateSearch is on', async () => {
      await searchFnOf(factory({ immediateSearch: true }))('hq', [])
      expect(searchRemoteOffices).toHaveBeenCalledWith({ name: 'hq', selectedName: [] }, 1000)
    })

    it('passes the already-selected item texts as selectedName', async () => {
      await searchFnOf(factory())('hq', [{ text: 'Alpha' }, { text: 'Beta' }])
      expect(searchRemoteOffices.mock.calls[0][0].selectedName).toEqual(['Alpha', 'Beta'])
    })

    it('returns the store payload unchanged', async () => {
      searchRemoteOffices.mockResolvedValue({ items: [{ id: 2 }], total: 1 })
      await expect(searchFnOf(factory())('hq', [])).resolves.toEqual({
        items: [{ id: 2 }],
        total: 1,
      })
    })

    it('swallows a rejection into an empty list', async () => {
      searchRemoteOffices.mockRejectedValue(new Error('search failed'))
      await expect(searchFnOf(factory())('hq', [])).resolves.toEqual({ items: [] })
    })
  })

  describe('events', () => {
    // The component emits the hyphenated 'update:model-value'. Vue camelizes on
    // lookup, so a parent's v-model still receives it -- but wrapper.emitted()
    // records the name as emitted.
    it('re-emits the selection as update:model-value', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('update:model-value', 4)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:model-value')[0]).toEqual([4])
    })

    it('coerces a cleared selection to the unassigned value of 0', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('update:model-value', undefined)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:model-value')[0]).toEqual([0])
    })

    it('coerces null and empty string to 0 as well', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('update:model-value', null)
      dropdownOf(wrapper).vm.$emit('update:model-value', '')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:model-value')[0]).toEqual([0])
      expect(wrapper.emitted('update:model-value')[1]).toEqual([0])
    })

    it('re-emits selected with the payload untouched', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('selected', { id: 2, name: 'HQ' })
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('selected')[0]).toEqual([{ id: 2, name: 'HQ' }])
    })
  })
})
