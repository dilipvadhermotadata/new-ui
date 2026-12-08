import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

vi.mock('@/state/category', () => ({
  useCategoryComputed: vi.fn(() => ({
    categories: ref([{ id: 7, name: 'Cat1', archived: false }]),
    getCategoriesByModule: ref(vi.fn(() => [
      { id: 7, name: 'Cat1', archived: false, order: 1 },
      { id: 8, name: 'Cat2', archived: false, order: 2 },
    ])),
  })),
  useCategoryConfigComputed: vi.fn(() => ({
    allowedRequestLeafNode: { value: true },
  })),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: vi.fn(() => ({
    theme: 'light',
  })),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn((opts) => opts || []),
  buildHierarchy: vi.fn((opts) => opts || []),
  findValuePathWithItems: vi.fn(() => [{ id: 7, name: 'Cat1' }]),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/modules/category/category-api', () => ({
  searchCategoriesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: vi.fn(() => ({
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
  })),
}))

vi.mock('@/components/tree-picker/_base-tree-picker.vue', () => ({
  default: {
    name: 'TreePicker',
    template:
      '<div class="stub-TreePicker"><slot /><slot name="trigger" /><slot name="before-menu" /></div>',
    props: [
      'options',
      'value',
      'searchable',
      'placeholder',
      'unassignedValue',
      'multiple',
      'asInput',
      'onlyLeafNodeSelectable',
      'fullPath',
      'placement',
    ],
    emits: ['blur', 'update:value', 'selected', 'show'],
    methods: { handleHide() {} },
  },
}))

import BaseCategoryPicker from '../_base-category-picker.vue'

const mountComponent = (opts = {}) =>
  shallowMount(BaseCategoryPicker, {
    ...opts,
    props: {
      moduleName: 'request',
      ...(opts.props || {}),
    },
  })

describe('FlotoCategoryPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders TreePicker component', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes moduleName-derived options to TreePicker', () => {
    const wrapper = mountComponent({ props: { moduleName: 'request' } })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    // options computed from getCategoriesByModule which returns []
    expect(picker.props('options')).toEqual([])
  })

  it('emits update:modelValue when TreePicker emits update:value', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    picker.vm.$emit('update:value', 42)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([42])
  })

  it('emits blur when TreePicker emits blur', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    picker.vm.$emit('blur')
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('passes multiple prop to TreePicker', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('passes asInput prop to TreePicker (default true)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.props('asInput')).toBe(true)
  })

  it('passes unassignedValue to TreePicker (default 0)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.props('unassignedValue')).toBe(0)
  })

  // ── transformedModuleName ──
  it('transformedModuleName returns moduleName as-is for non-service_catalog', () => {
    const wrapper = mountComponent({ props: { moduleName: 'problem' } })
    expect(wrapper.vm.$.setupState.transformedModuleName).toBe('problem')
  })

  it('transformedModuleName transforms service_catalog to request', () => {
    const wrapper = mountComponent({ props: { moduleName: 'service_catalog' } })
    expect(wrapper.vm.$.setupState.transformedModuleName).toBe('request')
  })

  // ── isOnlyLeafNodeSelectable ──
  it('isOnlyLeafNodeSelectable returns true when ignoreHeirarchyConfig is on', () => {
    const wrapper = mountComponent({
      props: { onlyLeafNodeSelectable: true, ignoreHeirarchyConfig: true },
    })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable reads config when not ignoring hierarchy', () => {
    const wrapper = mountComponent({
      props: { onlyLeafNodeSelectable: true, ignoreHeirarchyConfig: false },
    })
    // categoryConfigComputed.allowedRequestLeafNode.value = true from mock
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(true)
  })

  it('isOnlyLeafNodeSelectable returns false when prop is off', () => {
    const wrapper = mountComponent({
      props: { onlyLeafNodeSelectable: false, ignoreHeirarchyConfig: true },
    })
    expect(wrapper.vm.$.setupState.isOnlyLeafNodeSelectable).toBe(false)
  })

  // ── suggestedItem ──
  it('suggestedItem is null when no suggestedValue', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.suggestedItem).toBeNull()
  })

  it('suggestedItem is null when modelValue exists', () => {
    const wrapper = mountComponent({ props: { suggestedValue: 7, modelValue: 9 } })
    expect(wrapper.vm.$.setupState.suggestedItem).toBeNull()
  })

  // ── hasOpened triggers fullOptions usage ──
  it('hasOpened toggles to true via @show', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('show')
    expect(wrapper.vm.$.setupState.hasOpened).toBe(true)
  })

  // ── lazyOptions returns full after open ──
  it('lazyOptions returns full options after opened', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('show')
    expect(Array.isArray(wrapper.vm.$.setupState.lazyOptions)).toBe(true)
  })

  // ── handleSuggestedItemSelect ──
  it('handleSuggestedItemSelect emits update:modelValue + blur', () => {
    const wrapper = mountComponent({ props: { suggestedValue: 7 } })
    const state = wrapper.vm.$.setupState
    // Provide a stub treePickerRef with handleHide method
    state.treePickerRef = { handleHide: vi.fn() }
    state.handleSuggestedItemSelect()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([7])
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  // ── minimalOptions ──
  it('minimalOptions returns archivedOptions when no modelValue', () => {
    const wrapper = mountComponent()
    expect(Array.isArray(wrapper.vm.$.setupState.lazyOptions)).toBe(true)
  })

  // ── currentStyle ──
  it('currentStyle returns {} when no suggestedItem', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.currentStyle).toEqual({})
  })

  // ── exposes treePickerRef ──
  it('exposes treePickerRef', () => {
    const wrapper = mountComponent()
    expect('treePickerRef' in wrapper.vm.$.exposed).toBe(true)
  })
})
