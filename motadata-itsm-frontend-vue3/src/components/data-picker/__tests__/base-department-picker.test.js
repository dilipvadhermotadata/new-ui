import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockDepartmentConfig = {
  requestOnlyLeafNodeSelectable: { value: false },
  problemOnlyLeafNodeSelectable: { value: false },
  changeOnlyLeafNodeSelectable: { value: false },
  releaseOnlyLeafNodeSelectable: { value: false },
}

vi.mock('@/state/department', () => ({
  useDepartmentComputed: vi.fn(() => ({
    departmentOptions: { value: [] },
  })),
  useDepartmentConfigComputed: vi.fn(() => mockDepartmentConfig),
  getDepartmentsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
  buildHierarchy: vi.fn(() => []),
  findValuePathWithItems: vi.fn(() => []),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

import DepartmentPicker from '../_base-department-picker.vue'

describe('FlotoDepartmentPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    Object.values(mockDepartmentConfig).forEach((flag) => {
      flag.value = false
    })
  })

  const factory = (props = {}) =>
    shallowMount(DepartmentPicker, {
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
              'fullPath',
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

  it('emits update:modelValue when FlotoTreePicker emits update:model-value', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    await picker.vm.$emit('update:model-value', 5)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([5])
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
    const wrapper = factory({ placeholder: 'Pick a department' })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('placeholder')).toBe('Pick a department')
  })

  it('emits selected event when picker emits selected', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    await picker.vm.$emit('selected', { id: 1 })
    expect(wrapper.emitted('selected')).toBeTruthy()
  })

  it('hasOpened is false initially', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.hasOpened).toBe(false)
  })

  it('sets hasOpened on show emit', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    await picker.vm.$emit('show')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.hasOpened).toBe(true)
  })

  it('fullOptions computed returns array', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.fullOptions).toEqual([])
  })

  it('minimalOptions computed returns array', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.minimalOptions).toEqual([])
  })

  it('minimalOptions with modelValue navigates tree', () => {
    const wrapper = factory({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    expect(Array.isArray(state.minimalOptions)).toBe(true)
  })

  it('transformedModuleName returns request for SERVICE_CATALOG', () => {
    const wrapper = factory({ moduleName: 'service_catalog' })
    expect(wrapper.vm.$.setupState.transformedModuleName).toBe('request')
  })

  it('transformedModuleName returns the same module name otherwise', () => {
    const wrapper = factory({ moduleName: 'change' })
    expect(wrapper.vm.$.setupState.transformedModuleName).toBe('change')
  })

  it('isOnlyLeafNodeSelectable returns onlyLeafNodeSelectable for ignoreHeirarchyConfig', () => {
    const wrapper = factory({ moduleName: 'request', ignoreHeirarchyConfig: true })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable returns false without moduleName', () => {
    const wrapper = factory({ onlyLeafNodeSelectable: false })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  // Bug 43143: the flag was read off the department data store under a key that
  // only exists on the config store, so parent nodes stayed selectable.
  it('isOnlyLeafNodeSelectable true when hierarchy config enables it for the module', () => {
    mockDepartmentConfig.requestOnlyLeafNodeSelectable.value = true
    const wrapper = factory({ moduleName: 'request' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable false when hierarchy config disables it for the module', () => {
    mockDepartmentConfig.requestOnlyLeafNodeSelectable.value = false
    const wrapper = factory({ moduleName: 'request' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  it('isOnlyLeafNodeSelectable reads the flag per module', () => {
    mockDepartmentConfig.requestOnlyLeafNodeSelectable.value = true
    mockDepartmentConfig.changeOnlyLeafNodeSelectable.value = false
    expect(factory({ moduleName: 'request' }).vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
    expect(factory({ moduleName: 'change' }).vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  it('isOnlyLeafNodeSelectable maps service_catalog to the request flag', () => {
    mockDepartmentConfig.requestOnlyLeafNodeSelectable.value = true
    const wrapper = factory({ moduleName: 'service_catalog' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable false for a module with no leaf-node flag', () => {
    const wrapper = factory({ moduleName: 'asset_hardware' })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  it('lazyOptions returns minimalOptions before opened', () => {
    const wrapper = factory({ modelValue: 1 })
    expect(Array.isArray(wrapper.vm.$.setupState.lazyOptions)).toBe(true)
  })

  it('lazyOptions returns fullOptions after opened', async () => {
    const wrapper = factory({ modelValue: 1 })
    const state = wrapper.vm.$.setupState
    state.hasOpened = true
    await wrapper.vm.$nextTick()
    expect(Array.isArray(state.lazyOptions)).toBe(true)
  })

  it('fetchMissingDepartments calls API', async () => {
    const { getDepartmentsApi } = await import('@/state/department')
    const wrapper = factory()
    wrapper.vm.$.setupState.fetchMissingDepartments([5, 6])
    expect(getDepartmentsApi).toHaveBeenCalled()
  })

  it('passes additional-options to lazyOptions', () => {
    const wrapper = shallowMount(DepartmentPicker, {
      attrs: { 'additional-options': [{ id: 99 }] },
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
    expect(picker.props('options')).toEqual([{ id: 99 }])
  })
})
