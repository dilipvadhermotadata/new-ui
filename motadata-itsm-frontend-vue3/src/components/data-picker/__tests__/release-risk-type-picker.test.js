import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { state, fetchReleaseRiskTypes, getRiskTypesApi, buildRelationalQualificationStructure } =
  vi.hoisted(() => ({
    // Filled with real refs by the mock factory below. The component watches
    // isReleaseRiskTypeLoadedOption, and a plain { value } object is not a valid
    // watch source -- Vue warns and the watcher never fires.
    state: {},
    fetchReleaseRiskTypes: vi.fn(),
    getRiskTypesApi: vi.fn(),
    buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
      field,
      op,
      value,
      type,
      source,
    })),
  }))

vi.mock('@/state/release-risk-type/helpers', async () => {
  const { ref } = await import('vue')
  state.releaseReleaseRiskTypeOptions = ref([])
  state.isReleaseRiskTypeLoadedOption = ref(false)
  return {
    useReleaseRiskTypeComputed: vi.fn(() => state),
    useReleaseRiskTypeMethods: vi.fn(() => ({ fetchReleaseRiskTypes })),
  }
})
vi.mock('@/data/qualification', () => ({ buildRelationalQualificationStructure }))
vi.mock('@/modules/release-management/api/risk-type-api', () => ({ getRiskTypesApi }))

import ReleaseRiskTypePicker from '../release-risk-type-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['options', 'searchable', 'modelValue'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}, attrs = {}) =>
  shallowMount(ReleaseRiskTypePicker, {
    props,
    attrs,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (w) => w.findComponent(DropdownStub)

describe('ReleaseRiskTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.releaseReleaseRiskTypeOptions.value = []
    state.isReleaseRiskTypeLoadedOption.value = true
    getRiskTypesApi.mockResolvedValue({ items: [] })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named ReleaseRiskTypePicker', () => {
      expect(ReleaseRiskTypePicker.name).toBe('ReleaseRiskTypePicker')
    })

    it('defaults searchable to true and forwards an explicit false', () => {
      expect(dropdownOf(factory()).props('searchable')).toBe(true)
      expect(dropdownOf(factory({ searchable: false })).props('searchable')).toBe(false)
    })

    it('forwards the model value down', () => {
      state.releaseReleaseRiskTypeOptions.value = [{ id: 3, key: 3 }]
      expect(dropdownOf(factory({ modelValue: 3 })).props('modelValue')).toBe(3)
    })
  })

  describe('options', () => {
    it('is empty when the store holds nothing', () => {
      expect(dropdownOf(factory()).props('options')).toEqual([])
    })

    it('tolerates a null option list from the store', () => {
      state.releaseReleaseRiskTypeOptions.value = null
      expect(dropdownOf(factory()).props('options')).toEqual([])
    })

    it('hides archived options', () => {
      state.releaseReleaseRiskTypeOptions.value = [
        { id: 1, key: 1, archived: false },
        { id: 2, key: 2, archived: true },
      ]
      expect(
        dropdownOf(factory())
          .props('options')
          .map((o) => o.id)
      ).toEqual([1])
    })

    it('re-adds the archived option that is currently selected, marked disabled', () => {
      state.releaseReleaseRiskTypeOptions.value = [
        { id: 1, key: 1, archived: false },
        { id: 2, key: 2, archived: true },
      ]
      const options = dropdownOf(factory({ modelValue: 2 })).props('options')
      expect(options.map((o) => o.id)).toEqual([1, 2])
      expect(options.find((o) => o.id === 2).disabled).toBe(true)
    })

    it('does not duplicate a selected option that is already available', () => {
      state.releaseReleaseRiskTypeOptions.value = [{ id: 1, key: 1, archived: false }]
      expect(dropdownOf(factory({ modelValue: 1 })).props('options')).toHaveLength(1)
    })

    it('accepts an array model value', () => {
      state.releaseReleaseRiskTypeOptions.value = [
        { id: 1, key: 1, archived: true },
        { id: 2, key: 2, archived: true },
      ]
      const options = dropdownOf(factory({ modelValue: [1, 2] })).props('options')
      expect(options.map((o) => o.id).sort()).toEqual([1, 2])
    })
  })

  describe('loading on mount', () => {
    it('fetches risk types when the store is not loaded', () => {
      state.isReleaseRiskTypeLoadedOption.value = false
      factory()
      expect(fetchReleaseRiskTypes).toHaveBeenCalledTimes(1)
    })

    it('does not fetch when the store is already loaded', () => {
      state.isReleaseRiskTypeLoadedOption.value = true
      factory()
      expect(fetchReleaseRiskTypes).not.toHaveBeenCalled()
    })
  })

  describe('mandatory default selection', () => {
    it('selects the first option key when mandatory and nothing is set', async () => {
      state.releaseReleaseRiskTypeOptions.value = [
        { id: 1, key: 'low' },
        { id: 2, key: 'high' },
      ]
      const wrapper = factory({ mandatory: true })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['low'])
      expect(wrapper.emitted('set-default-value')[0]).toEqual(['low'])
    })

    it('does not select a default when not mandatory', async () => {
      state.releaseReleaseRiskTypeOptions.value = [{ id: 1, key: 'low' }]
      const wrapper = factory({ mandatory: false })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('does not override an existing model value', async () => {
      state.releaseReleaseRiskTypeOptions.value = [{ id: 1, key: 'low' }]
      const wrapper = factory({ mandatory: true, modelValue: 1 })
      await flushPromises()
      expect(wrapper.emitted('set-default-value')).toBeUndefined()
    })

    it('emits nothing when mandatory but there are no options', async () => {
      state.releaseReleaseRiskTypeOptions.value = []
      const wrapper = factory({ mandatory: true })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('selects a default once the store finishes loading', async () => {
      state.isReleaseRiskTypeLoadedOption.value = false
      state.releaseReleaseRiskTypeOptions.value = [{ id: 1, key: 'low' }]
      const wrapper = factory({ mandatory: true })
      await flushPromises()
      state.isReleaseRiskTypeLoadedOption.value = true
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['low'])
    })
  })

  describe('missing (archived) values', () => {
    it('does nothing when no model value is set', async () => {
      factory()
      await flushPromises()
      expect(getRiskTypesApi).not.toHaveBeenCalled()
    })

    it('does nothing when the value is already available', async () => {
      state.releaseReleaseRiskTypeOptions.value = [{ id: 1, key: 1 }]
      factory({ modelValue: 1 })
      await flushPromises()
      expect(getRiskTypesApi).not.toHaveBeenCalled()
    })

    it('fetches the missing ids scoped to archived records', async () => {
      factory({ modelValue: 42 })
      await flushPromises()
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [42],
        'long',
        'db'
      )
      expect(getRiskTypesApi).toHaveBeenCalledWith(
        { quals: [{ field: 'id', op: 'in', value: [42], type: 'long', source: 'db' }] },
        undefined,
        undefined,
        { archived: true }
      )
    })

    it('treats ids offered as additional options as available', async () => {
      factory({ modelValue: 42 }, { 'additional-options': [{ id: 42 }] })
      await flushPromises()
      expect(getRiskTypesApi).not.toHaveBeenCalled()
    })

    it('appends the fetched archived options, disabling them', async () => {
      getRiskTypesApi.mockResolvedValue({
        items: [{ id: 42, key: 42, archived: true, name: 'Retired' }],
      })
      const wrapper = factory({ modelValue: 42 })
      await flushPromises()
      const options = dropdownOf(wrapper).props('options')
      expect(options.map((o) => o.id)).toContain(42)
      expect(options.find((o) => o.id === 42).disabled).toBe(true)
    })

    it('keeps an explicit disabled flag when the record is not archived', async () => {
      getRiskTypesApi.mockResolvedValue({
        items: [{ id: 42, key: 42, archived: false, disabled: true }],
      })
      const wrapper = factory({ modelValue: 42 })
      await flushPromises()
      expect(
        dropdownOf(wrapper)
          .props('options')
          .find((o) => o.id === 42).disabled
      ).toBe(true)
    })

    it('tolerates an api response with no items', async () => {
      getRiskTypesApi.mockResolvedValue({})
      const wrapper = factory({ modelValue: 42 })
      await flushPromises()
      expect(dropdownOf(wrapper).props('options')).toEqual([])
    })

    it('logs and swallows an api rejection', async () => {
      getRiskTypesApi.mockRejectedValue(new Error('boom'))
      const wrapper = factory({ modelValue: 42 })
      await flushPromises()
      expect(console.error).toHaveBeenCalled()
      expect(dropdownOf(wrapper).props('options')).toEqual([])
    })

    it('does not fetch while the store is still loading', async () => {
      state.isReleaseRiskTypeLoadedOption.value = false
      factory({ modelValue: 42 })
      await flushPromises()
      expect(getRiskTypesApi).not.toHaveBeenCalled()
    })

    it('re-checks when the model value changes', async () => {
      const wrapper = factory({ modelValue: undefined })
      await flushPromises()
      expect(getRiskTypesApi).not.toHaveBeenCalled()
      await wrapper.setProps({ modelValue: 77 })
      await flushPromises()
      expect(getRiskTypesApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('validateArchivedValue', () => {
    it('resets to the unassigned value instead of fetching', async () => {
      const wrapper = factory({ modelValue: 42, validateArchivedValue: true })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
      expect(getRiskTypesApi).not.toHaveBeenCalled()
    })

    // KNOWN SOURCE BUG: `multiple` is read as props.multiple but never declared
    // in defineProps, so it is always undefined and `!props.multiple` is always
    // true. A multiple-select picker therefore takes the reset branch too,
    // wiping the selection instead of loading the archived options. Asserting
    // the behaviour as it actually is -- not as it was meant to be.
    it('also resets when multiple is passed, because the prop is undeclared', async () => {
      const wrapper = factory(
        { modelValue: [42, 43], validateArchivedValue: true },
        { multiple: true }
      )
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
      expect(getRiskTypesApi).not.toHaveBeenCalled()
    })

    it('still fetches normally when the flag is off', async () => {
      factory({ modelValue: 42, validateArchivedValue: false })
      await flushPromises()
      expect(getRiskTypesApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('events', () => {
    it('re-emits update:modelValue from the dropdown', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('update:modelValue', 9)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([9])
    })

    it('forwards a cleared value unchanged, without coercing it', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('update:modelValue', null)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([null])
    })
  })
})
