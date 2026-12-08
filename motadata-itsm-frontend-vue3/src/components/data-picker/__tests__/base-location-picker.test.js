import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockLocationConfig = {
  requestOnlyLeafNodeSelectable: { value: false },
  problemOnlyLeafNodeSelectable: { value: false },
  changeOnlyLeafNodeSelectable: { value: false },
  releaseOnlyLeafNodeSelectable: { value: false },
}

const mockSearchLocations = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))

vi.mock('@/state/location', () => ({
  useLocationComputed: vi.fn(() => ({
    locationOptions: { value: [] },
  })),
  useLocationConfigComputed: vi.fn(() => mockLocationConfig),
  searchLocationsApi: vi.fn().mockResolvedValue({ items: [] }),
  useLocationMethods: () => ({
    resolveLocations: (ids) => mockSearchLocations(ids).then((d) => d.items || []),
  }),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
  buildHierarchy: vi.fn(() => []),
  findValuePathWithItems: vi.fn(() => []),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: vi.fn(() => ({
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
  })),
}))

import LocationPicker from '../_base-location-picker.vue'

describe('FlotoLocationPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    Object.values(mockLocationConfig).forEach((flag) => {
      flag.value = false
    })
  })

  const factory = (props = {}) =>
    shallowMount(LocationPicker, {
      props,
      global: {
        stubs: {
          FlotoTreePicker: {
            name: 'FlotoTreePicker',
            template: '<div class="stub-FlotoTreePicker"><slot /></div>',
            props: [
              'options',
              'value',
              'searchable',
              'placeholder',
              'unassignedValue',
              'multiple',
              'asInput',
              'onlyLeafNodeSelectable',
            ],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoTreePicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes searchable to FlotoTreePicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    // searchable is a bare boolean prop — Vue passes it as '' (truthy string) to the stub prop
    const val = picker.props('searchable')
    expect(val === true || val === '').toBe(true)
  })

  it('passes unassigned-value default of 0', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('unassignedValue')).toBe(0)
  })

  it('passes multiple prop', () => {
    const wrapper = factory({ multiple: true })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('emits update:modelValue when FlotoTreePicker emits update:value', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    await picker.vm.$emit('update:value', 10)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([10])
  })

  it('emits blur when FlotoTreePicker emits blur', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    await picker.vm.$emit('blur')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('computes placeholder from tc when not provided', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('placeholder')).toBe('select')
  })

  it('uses provided placeholder when given', () => {
    const wrapper = factory({ placeholder: 'Pick a location' })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('placeholder')).toBe('Pick a location')
  })

  it('emits selected when picker emits selected', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    await picker.vm.$emit('selected', { id: 9 })
    expect(wrapper.emitted('selected')).toBeTruthy()
  })

  it('sets hasOpened on show emit', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(wrapper.vm.$.setupState.hasOpened).toBe(false)
    await picker.vm.$emit('show')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.hasOpened).toBe(true)
  })

  it('fullOptions returns array', () => {
    expect(factory().vm.$.setupState.fullOptions).toEqual([])
  })

  it('minimalOptions returns empty array when no modelValue', () => {
    expect(factory().vm.$.setupState.minimalOptions).toEqual([])
  })

  it('minimalOptions with modelValue traverses', () => {
    const wrapper = factory({ modelValue: 5 })
    expect(Array.isArray(wrapper.vm.$.setupState.minimalOptions)).toBe(true)
  })

  it('transformedModuleName converts service_catalog to request', () => {
    const wrapper = factory({ moduleName: 'service_catalog' })
    expect(wrapper.vm.$.setupState.transformedModuleName).toBe('request')
  })

  it('transformedModuleName passes through other modules', () => {
    const wrapper = factory({ moduleName: 'asset_hardware' })
    expect(wrapper.vm.$.setupState.transformedModuleName).toBe('asset_hardware')
  })

  it('isOnlyLeafNodeSelectable respects ignoreHeirarchyConfig', () => {
    const wrapper = factory({ ignoreHeirarchyConfig: true })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable false when onlyLeafNodeSelectable false', () => {
    const wrapper = factory({ onlyLeafNodeSelectable: false })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  // Bug 43143: the flag was read off the location tree data instead of the
  // hierarchy config, so parent nodes stayed selectable with the flag enabled.
  it('isOnlyLeafNodeSelectable true when hierarchy config enables it for the module', () => {
    mockLocationConfig.requestOnlyLeafNodeSelectable.value = true
    const wrapper = factory({ moduleName: 'request' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable false when hierarchy config disables it for the module', () => {
    mockLocationConfig.requestOnlyLeafNodeSelectable.value = false
    const wrapper = factory({ moduleName: 'request' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  it('isOnlyLeafNodeSelectable reads the flag per module', () => {
    mockLocationConfig.requestOnlyLeafNodeSelectable.value = true
    mockLocationConfig.problemOnlyLeafNodeSelectable.value = false
    expect(factory({ moduleName: 'request' }).vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
    expect(factory({ moduleName: 'problem' }).vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  it('isOnlyLeafNodeSelectable maps service_catalog to the request flag', () => {
    mockLocationConfig.requestOnlyLeafNodeSelectable.value = true
    const wrapper = factory({ moduleName: 'service_catalog' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable false for a module with no leaf-node flag', () => {
    const wrapper = factory({ moduleName: 'asset_hardware' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  it('lazyOptions returns array', () => {
    expect(Array.isArray(factory().vm.$.setupState.lazyOptions)).toBe(true)
  })

  it('lazyOptions includes additional-options', () => {
    const wrapper = shallowMount(LocationPicker, {
      attrs: { 'additional-options': [{ id: 1 }] },
      global: {
        stubs: {
          FlotoTreePicker: {
            name: 'FlotoTreePicker',
            template: '<div />',
            props: ['options'],
          },
        },
      },
    })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('options')).toEqual([{ id: 1 }])
  })

  it('fetchMissingLocations resolves ids through the lookup store', async () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.fetchMissingLocations([1])
    expect(mockSearchLocations).toHaveBeenCalledWith([1])
  })
})
