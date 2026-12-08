import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Reactive store ref so tests can simulate the store populating AFTER mount
// (the cold page-load race). `__assetTypesRef` is an extra mock export used
// only by this test file to drive that transition.
vi.mock('@state/asset-type/helpers', async () => {
  const { ref } = await import('vue')
  const assetTypesRef = ref([])
  return {
    useAssetTypeComputed: vi.fn(() => ({
      assetTypes: assetTypesRef,
    })),
    __assetTypesRef: assetTypesRef,
  }
})

// Permissions come from the preference store (Vue 2 parity). A reactive ref so
// tests can swap the acting user's role without remounting the mock.
vi.mock('@state/preference/helpers', async () => {
  const { ref } = await import('vue')
  const myAllowedModulesRef = ref([
    'asset.hardware_software_asset',
    'asset.non_it_asset',
    'asset.consumable_asset',
  ])
  return {
    usePreferenceComputed: vi.fn(() => ({
      myAllowedModules: myAllowedModulesRef,
    })),
    // Unused by this component, but the real module exports them — omitting them
    // would hand `undefined` to any child that starts importing them later.
    usePreferenceMethods: vi.fn(() => ({})),
    usePreferenceStore: vi.fn(() => ({})),
    __myAllowedModulesRef: myAllowedModulesRef,
  }
})

vi.mock('@data/recursive', () => ({
  // Pass-through so `options` reflects the store contents and the mandatory
  // default-selection logic can find a match by systemName.
  flattenRecursive: vi.fn((x) => (Array.isArray(x) ? x : [])),
  buildHierarchy: vi.fn((x) => (Array.isArray(x) ? x : [])),
  // With permissions populated, the component rebuilds `options` from
  // findValueObject(assetTypes, systemName, 'children', 'systemName') for each
  // allowed type. Return the matching store item (case-insensitive) so the
  // hardware asset type survives into `options.value` and the mandatory
  // default-selection logic can find it by systemName.
  findValueObject: vi.fn((list, value) => {
    const items = Array.isArray(list) ? list : []
    // A numeric availableAssetType is looked up by id and must report
    // "not found" so the picker can collapse the tree to nothing.
    if (typeof value === 'number') {
      return items.find((o) => o && o.id === value)
    }
    const match = items.find(
      (o) => o && o.systemName && String(o.systemName).toLowerCase() === String(value).toLowerCase()
    )
    return match || { children: [] }
  }),
}))

vi.mock('../../data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@modules/asset-management/api/asset-type-api', () => ({
  searchAssetTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'hardware',
    asset_software: 'software',
    asset_non_it: 'non_it',
    asset_consumable: 'consumable',
  },
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key) => key),
    tc: vi.fn((key) => key),
  })),
}))

vi.mock('@/components/tree-picker/_base-tree-picker.vue', () => ({
  default: {
    name: 'TreePicker',
    template:
      '<div class="stub-TreePicker"><slot /><slot name="trigger" /><slot name="trigger-prefix-text" /></div>',
    props: [
      'options',
      'value',
      'searchable',
      'placeholder',
      'unassignedValue',
      'multiple',
      'disabled',
    ],
    emits: ['blur', 'update:value', 'change', 'selected'],
  },
}))

vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: {
    name: 'CutomIcon',
    template: '<span class="stub-CutomIcon" />',
    props: ['name', 'size'],
  },
}))

import AssetTypePicker from '../_base-asset-type-picker.vue'
import { __assetTypesRef } from '@state/asset-type/helpers'
import { __myAllowedModulesRef } from '@state/preference/helpers'

const ALL_ASSET_PERMISSIONS = [
  'asset.hardware_software_asset',
  'asset.non_it_asset',
  'asset.consumable_asset',
]

describe('FlotoAssetTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Reset the simulated store to empty before each test
    __assetTypesRef.value = []
    __myAllowedModulesRef.value = [...ALL_ASSET_PERMISSIONS]
  })

  const factory = (props = {}) =>
    shallowMount(AssetTypePicker, {
      props,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders TreePicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes placeholder to TreePicker', () => {
    const wrapper = factory({ placeholder: 'Pick asset type' })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.attributes('placeholder')).toBe('Pick asset type')
  })

  it('passes multiple prop to TreePicker', () => {
    const wrapper = factory({ multiple: true })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.attributes('multiple')).toBe('true')
  })

  it('passes disabled prop to TreePicker', () => {
    const wrapper = factory({ disabled: true })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.attributes('disabled')).toBe('true')
  })

  it('emits update:modelValue on value change', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('update:value', 42)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(42)
  })

  it('emits blur', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('blur')
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('parses string modelValue to number', () => {
    const wrapper = factory({ modelValue: '123' })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    expect(picker.attributes('value')).toBe('123')
  })

  describe('mandatory default selection on async store load', () => {
    const hardwareType = { id: 5, systemName: 'Hardware', order: 1, archived: false }

    it('selects the mandatory default once the store populates AFTER mount (cold refresh)', async () => {
      // Store is empty at mount, mimicking a hard page refresh where the
      // asset-type store has not finished loading yet.
      const wrapper = factory({ mandatory: true, systemName: 'Hardware' })
      await flushPromises()
      // Bug repro: with an empty store at mount, nothing is selected yet.
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()

      // Store finishes loading after the picker mounted.
      __assetTypesRef.value = [hardwareType]
      await flushPromises()

      // Fix: the default must now be applied so downstream support-data APIs
      // receive a valid assetType instead of producing "No Data Found".
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toBe(5)
    })

    it('selects the mandatory default at mount when the store is already warm', async () => {
      __assetTypesRef.value = [hardwareType]
      const wrapper = factory({ mandatory: true, systemName: 'Hardware' })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toBe(5)
    })

    it('does not override an existing value when the store populates late', async () => {
      const wrapper = factory({ mandatory: true, systemName: 'Hardware', modelValue: 99 })
      await flushPromises()
      __assetTypesRef.value = [hardwareType]
      await flushPromises()
      // A value is already set, so the late store load must not re-select.
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('does not auto-select when not mandatory even if the store loads late', async () => {
      const wrapper = factory({ mandatory: false, systemName: 'Hardware' })
      await flushPromises()
      __assetTypesRef.value = [hardwareType]
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('does not override an explicit 0 (unassigned) value when the store loads late', async () => {
      // 0 is the unassigned sentinel but a legitimate, intentional selection —
      // the mandatory default must not clobber it.
      const wrapper = factory({ mandatory: true, systemName: 'Hardware', modelValue: 0 })
      await flushPromises()
      __assetTypesRef.value = [hardwareType]
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })
  })

  // ── handleChange emits selected when found ──
  it('handleChange emits change when picker emits change', async () => {
    const wrapper = factory({ modelValue: 1 })
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('change', 99)
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handleChange emits selected null when value is 0', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('change', 0)
    const selectedEmissions = wrapper.emitted('selected') || []
    // Last selected event should be null
    expect(selectedEmissions[selectedEmissions.length - 1]).toEqual([null])
  })

  it('emits selected when picker emits selected', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'TreePicker' })
    await picker.vm.$emit('selected', { id: 7 })
    expect(wrapper.emitted('selected')).toBeTruthy()
  })

  // ── computed: parsedValue array ──
  it('parsedValue handles array modelValue', () => {
    const wrapper = factory({ modelValue: ['1', '2'] })
    const state = wrapper.vm.$.setupState
    expect(state.parsedValue).toEqual([1, 2])
  })

  it('parsedValue returns undefined when modelValue is undefined', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.parsedValue).toBeUndefined()
  })

  it('parsedValue returns undefined when modelValue is null', () => {
    const wrapper = factory({ modelValue: null })
    const state = wrapper.vm.$.setupState
    expect(state.parsedValue).toBeUndefined()
  })

  // ── availableTypesBasedOnPermissions ──
  it('availableTypesBasedOnPermissions returns availableAssetType when provided', () => {
    const wrapper = factory({ availableAssetType: ['hardware'] })
    const state = wrapper.vm.$.setupState
    expect(state.availableTypesBasedOnPermissions).toEqual(['hardware'])
  })

  it('availableTypesBasedOnPermissions reflects user permissions', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.availableTypesBasedOnPermissions).toEqual([
      'hardware',
      'software',
      'non_it',
      'consumable',
    ])
  })

  // Regression: permissions were read off authStore, which has no
  // myAllowedModules, so this always came back undefined and every role saw
  // every asset type.
  it('restricts a consumable-only role (Patch Manager) to consumable types', () => {
    __myAllowedModulesRef.value = ['asset.consumable_asset']
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.availableTypesBasedOnPermissions).toEqual(['consumable'])
  })

  it('excludes consumable for a role without the consumable permission', () => {
    __myAllowedModulesRef.value = ['asset.hardware_software_asset']
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.availableTypesBasedOnPermissions).toEqual(['hardware', 'software'])
  })

  it('builds options from only the permitted root types', () => {
    __myAllowedModulesRef.value = ['asset.consumable_asset']
    __assetTypesRef.value = [
      { id: 1, systemName: 'hardware', name: 'Hardware', order: 1, children: [] },
      { id: 2, systemName: 'software', name: 'Software', order: 2, children: [] },
      { id: 3, systemName: 'non_it', name: 'Non IT Assets', order: 3, children: [] },
      { id: 4, systemName: 'consumable', name: 'Consumable Assets', order: 4, children: [] },
    ]
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.options.map((o) => o.systemName)).toEqual(['consumable'])
  })

  // ── pickerKey ──
  it('pickerKey is "1" when types are undefined', () => {
    __myAllowedModulesRef.value = []
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.pickerKey).toBe('1')
  })

  it('pickerKey is joined string when available types is non-empty', () => {
    const wrapper = factory({ availableAssetType: ['hardware', 'software'] })
    const state = wrapper.vm.$.setupState
    expect(state.pickerKey).toBe('hardware,software')
  })

  // ── iconName ──
  it('iconName returns systemName-based icon', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.iconName({ systemName: 'Hardware' })).toBe('hardwareIcon')
  })

  it('iconName returns otherIcon when no systemName', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.iconName({})).toBe('otherIcon')
  })

  it('iconName strips special chars from systemName', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.iconName({ systemName: 'Asset (Consumable)' })).toBe('assetconsumableIcon')
  })

  // ── placeholderText ──
  it('placeholderText uses prop when provided', () => {
    const wrapper = factory({ placeholder: 'Pick me' })
    const state = wrapper.vm.$.setupState
    expect(state.placeholderText).toBe('Pick me')
  })

  it('placeholderText falls back to t("select")', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(state.placeholderText).toBe('select')
  })

  // ── exposes treePickerRef ──
  it('exposes treePickerRef via defineExpose', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.exposed.treePickerRef).toBeDefined()
  })

  // ── availableAssetType by id ──
  describe('availableAssetType as a numeric id', () => {
    const hardwareType = { id: 5, systemName: 'Hardware', order: 1, archived: false }
    const softwareType = { id: 6, systemName: 'Software', order: 2, archived: false }

    it('keeps the permission-derived tree when no available type is given', () => {
      __assetTypesRef.value = [hardwareType, softwareType]
      const wrapper = factory()
      expect(wrapper.vm.$.setupState.options.map((o) => o.id).filter(Boolean)).toEqual([5, 6])
    })

    it('narrows the tree to the given asset type id', () => {
      __assetTypesRef.value = [hardwareType, softwareType]
      const wrapper = factory({ availableAssetType: 6 })
      expect(wrapper.vm.$.setupState.options.map((o) => o.id)).toEqual([6])
    })

    // Report/widget models hand the id down as a route- or form-sourced string;
    // findValueObject compares with === so it has to be coerced before lookup.
    it('accepts a string asset type id', () => {
      __assetTypesRef.value = [hardwareType, softwareType]
      const wrapper = factory({ availableAssetType: '5' })
      expect(wrapper.vm.$.setupState.options.map((o) => o.id)).toEqual([5])
    })

    it('yields no options when the asset type id is not available', () => {
      __assetTypesRef.value = [hardwareType, softwareType]
      const wrapper = factory({ availableAssetType: 999 })
      expect(wrapper.vm.$.setupState.options).toEqual([])
    })

    it('keeps the children of the selected asset type', () => {
      const withChildren = {
        id: 6,
        systemName: 'Software',
        order: 2,
        archived: false,
        children: [{ id: 7, systemName: 'SaaS', order: 1, archived: false }],
      }
      __assetTypesRef.value = [hardwareType, withChildren]
      const wrapper = factory({ availableAssetType: 6 })
      const [root] = wrapper.vm.$.setupState.options
      expect(root.id).toBe(6)
      expect(root.children.map((c) => c.id)).toEqual([7])
    })

    it('still resolves a system name, so existing callers are unaffected', () => {
      __assetTypesRef.value = [hardwareType, softwareType]
      const wrapper = factory({ availableAssetType: 'Software' })
      expect(wrapper.vm.$.setupState.options.map((o) => o.id)).toEqual([6])
    })
  })
  // ── configured order (Bug 46269) ──
  // The picker rebuilds its root list by iterating the permission list
  // (hardware, software, non_it, consumable) or the caller's availableAssetType
  // prop. That push order used to leak into the dropdown, so reordering asset
  // types under Admin > Asset Management > Asset Types had no visible effect.
  describe('configured asset type order', () => {
    // Admin drag-and-drop rewrote objOrder so Non IT is first and Hardware last.
    const reorderedStore = [
      {
        id: 3,
        systemName: 'non_it',
        name: 'Non IT Assets',
        order: 1,
        archived: false,
        children: [],
      },
      {
        id: 4,
        systemName: 'consumable',
        name: 'Consumable Assets',
        order: 2,
        archived: false,
        children: [],
      },
      { id: 2, systemName: 'software', name: 'Software', order: 3, archived: false, children: [] },
      { id: 1, systemName: 'hardware', name: 'Hardware', order: 4, archived: false, children: [] },
    ]

    it('orders the root types by configured order, not by the permission list', () => {
      __assetTypesRef.value = reorderedStore
      const wrapper = factory()
      expect(wrapper.vm.$.setupState.options.map((o) => o.systemName)).toEqual([
        'non_it',
        'consumable',
        'software',
        'hardware',
      ])
    })

    it('re-orders again when the configured order changes', () => {
      __assetTypesRef.value = reorderedStore.map((t) => ({
        ...t,
        // Reverse the configured order: Hardware back to the top.
        order: 5 - t.order,
      }))
      const wrapper = factory()
      expect(wrapper.vm.$.setupState.options.map((o) => o.systemName)).toEqual([
        'hardware',
        'software',
        'consumable',
        'non_it',
      ])
    })

    it('ignores the order the caller lists availableAssetType in', () => {
      __assetTypesRef.value = reorderedStore
      const wrapper = factory({ availableAssetType: ['hardware', 'software', 'non_it'] })
      expect(wrapper.vm.$.setupState.options.map((o) => o.systemName)).toEqual([
        'non_it',
        'software',
        'hardware',
      ])
    })

    it('leaves child order to the store tree', () => {
      __assetTypesRef.value = [
        {
          id: 1,
          systemName: 'hardware',
          name: 'Hardware',
          order: 4,
          archived: false,
          children: [
            { id: 11, systemName: 'Computer', order: 1, archived: false },
            { id: 12, systemName: 'Printer', order: 2, archived: false },
          ],
        },
        ...reorderedStore.filter((t) => t.systemName !== 'hardware'),
      ]
      const wrapper = factory()
      const options = wrapper.vm.$.setupState.options
      const hardware = options.find((o) => o.systemName === 'hardware')
      expect(options[0].systemName).toBe('non_it')
      expect(hardware.children.map((c) => c.id)).toEqual([11, 12])
    })
  })
})
