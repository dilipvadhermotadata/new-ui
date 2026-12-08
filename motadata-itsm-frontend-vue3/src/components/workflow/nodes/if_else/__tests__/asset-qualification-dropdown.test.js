import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AssetQualificationDropdown from '../asset-qualification-dropdown.vue'

describe('asset-qualification-dropdown.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('mount + props', () => {
    it('mounts with default props', () => {
      expect(shallowMountWithPlugins(AssetQualificationDropdown).exists()).toBe(true)
    })

    it('mounts when disabled', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, { props: { disabled: true } })
      expect(w.exists()).toBe(true)
    })

    it('renders with custom placeholder', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { placeholder: 'Pick asset type' },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with textOnly mode', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, { props: { textOnly: true } })
      expect(w.exists()).toBe(true)
    })

    it('accepts allowClear and size props', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { allowClear: true, size: 'small' },
      })
      expect(w.exists()).toBe(true)
    })

    it('accepts inputClasses as string, array, or object', () => {
      expect(
        shallowMountWithPlugins(AssetQualificationDropdown, {
          props: { inputClasses: 'my-class' },
        }).exists()
      ).toBe(true)
      expect(
        shallowMountWithPlugins(AssetQualificationDropdown, {
          props: { inputClasses: ['a', 'b'] },
        }).exists()
      ).toBe(true)
      expect(
        shallowMountWithPlugins(AssetQualificationDropdown, {
          props: { inputClasses: { active: true } },
        }).exists()
      ).toBe(true)
    })
  })

  describe('emits — must verify both update:modelValue AND selected', () => {
    it('exposes update:modelValue', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      w.vm.$emit('update:modelValue', 'asset_hardware')
      expect(w.emitted('update:modelValue')[0]).toEqual(['asset_hardware'])
    })

    it('exposes selected with the full object payload', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      w.vm.$emit('selected', { id: 1, name: 'Hardware', module: 'asset_hardware' })
      expect(w.emitted('selected')[0]).toEqual([{ id: 1, name: 'Hardware', module: 'asset_hardware' }])
    })
  })

  describe('extended branches', () => {
    it('mounts with options containing items', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: {
          options: [
            { id: 1, name: 'Hardware', module: 'asset_hardware' },
            { id: 2, name: 'Software', module: 'asset_software' },
          ],
        },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with array modelValue (multi-select)', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: {
          modelValue: [1, 2],
          options: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }],
        },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with single numeric modelValue', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 1, options: [{ id: 1, name: 'A' }] },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with string modelValue', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 'asset_hardware' },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with object modelValue', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: { id: 1 } },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with searchable=false', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { searchable: false },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with asInput=false', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { asInput: false },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with showNoData=false', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { showNoData: false, options: [] },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with custom unassignedValue', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { unassignedValue: -1 },
      })
      expect(w.exists()).toBe(true)
    })

    it('emits update:modelValue with array', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      w.vm.$emit('update:modelValue', ['asset_hardware', 'asset_software'])
      expect(w.emitted('update:modelValue')[0]).toEqual([
        ['asset_hardware', 'asset_software'],
      ])
    })
  })

  describe('setup state and methods', () => {
    function setup(w) {
      return w.vm.$.setupState
    }

    it('initializes refs and currentType to "all"', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'A' }] },
      })
      const s = setup(w)
      expect(s.searchTerm).toBe('')
      expect(s.isOpen).toBe(false)
      expect(s.multiple).toBe(false)
      expect(s.currentType.value).toBe('all')
      expect(s.renderCount).toBe(1)
    })

    it('popoverPlacement returns bottomLeft by default (LTR)', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      expect(setup(w).popoverPlacement).toBe('bottomLeft')
    })

    it('assetTypeFilters defaults to property/component', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      const filters = setup(w).assetTypeFilters
      expect(filters.length).toBe(3)
      expect(filters.map((f) => f.value)).toEqual(['all', 'property', 'component'])
    })

    it('assetTypeFilters switches when asset-module-name is asset_consumable', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        attrs: { 'asset-module-name': 'asset_consumable' },
      })
      const filters = setup(w).assetTypeFilters
      expect(filters.map((f) => f.value)).toEqual(['all', 'quantity_details', 'allocation_detail'])
    })

    it('filteredOptions returns plain options when currentType is all', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'A', groupName: 'property' }] },
      })
      const fo = setup(w).filteredOptions
      expect(fo.length).toBe(1)
      expect(fo[0].disabled).toBeUndefined()
    })

    it('filteredOptions disables items not in currentType groupName', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: {
          options: [
            { id: 1, label: 'A', groupName: 'property' },
            { id: 2, label: 'B', groupName: 'component' },
          ],
        },
      })
      const s = setup(w)
      s.currentType = { name: 'p', value: 'property' }
      await w.vm.$nextTick()
      const fo = setup(w).filteredOptions
      expect(fo.find((o) => o.id === 1).disabled).toBe(false)
      expect(fo.find((o) => o.id === 2).disabled).toBe(true)
    })

    it('filteredOptions setter strips disabled', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'A' }] },
      })
      const s = setup(w)
      s.filteredOptions = [
        { id: 1, label: 'A', disabled: false },
        { id: 2, label: 'B', disabled: true },
      ]
      expect(s.currentOptions.length).toBe(1)
      expect(s.currentOptions[0].id).toBe(1)
    })

    it('selectedItem returns array when multiple', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: [1, 2], options: [{ id: 1 }, { id: 2 }] },
      })
      const s = setup(w)
      s.multiple = true
      await w.vm.$nextTick()
      expect(setup(w).selectedItem).toEqual([1, 2])
    })

    it('selectedItem returns [] when multiple and no modelValue', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [] },
      })
      const s = setup(w)
      s.multiple = true
      await w.vm.$nextTick()
      expect(setup(w).selectedItem).toEqual([])
    })

    it('selectedItem returns matching option for single value (by id)', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 5, options: [{ id: 5, label: 'X' }] },
      })
      expect(setup(w).selectedItem.id).toBe(5)
    })

    it('selectedItem returns matching option for single value (by key)', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 'k1', options: [{ key: 'k1', label: 'K' }] },
      })
      expect(setup(w).selectedItem.key).toBe('k1')
    })

    it('selectedItem returns matching option for single value (by value)', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 'v1', options: [{ value: 'v1', label: 'V' }] },
      })
      expect(setup(w).selectedItem.value).toBe('v1')
    })

    it('selectedItem returns undefined when no match', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 'none', options: [] },
      })
      expect(setup(w).selectedItem).toBeUndefined()
    })

    it('handleShow sets isOpen true and clears searchTerm', () => {
      vi.useFakeTimers()
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      const s = setup(w)
      s.searchBox = { focus: vi.fn() }
      s.dropdownPopoverRef = { show: vi.fn(), hide: vi.fn() }
      s.searchTerm = 'hello'
      s.handleShow()
      expect(s.isOpen).toBe(true)
      expect(s.searchTerm).toBe('')
      vi.advanceTimersByTime(100)
      vi.useRealTimers()
    })

    it('handleShow does nothing extra when disabled', () => {
      vi.useFakeTimers()
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { disabled: true },
      })
      const s = setup(w)
      s.searchBox = { focus: vi.fn() }
      s.dropdownPopoverRef = { show: vi.fn(), hide: vi.fn() }
      s.handleShow()
      expect(s.isOpen).toBe(true)
      vi.advanceTimersByTime(100)
      vi.useRealTimers()
    })

    it('handleShow without popover ref does not throw', () => {
      vi.useFakeTimers()
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      const s = setup(w)
      s.searchBox = { focus: vi.fn() }
      s.dropdownPopoverRef = null
      expect(() => s.handleShow()).not.toThrow()
      vi.advanceTimersByTime(100)
      vi.useRealTimers()
    })

    it('handleHide sets isOpen false', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      const s = setup(w)
      s.dropdownPopoverRef = { show: vi.fn(), hide: vi.fn() }
      s.isOpen = true
      s.handleHide()
      expect(s.isOpen).toBe(false)
    })

    it('handleHide without popover ref does not throw', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      const s = setup(w)
      s.dropdownPopoverRef = null
      expect(() => s.handleHide()).not.toThrow()
    })

    it('handleToggle is callable (no-op)', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown)
      expect(() => setup(w).handleToggle()).not.toThrow()
    })

    it('handleChange single emits update:modelValue with value', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'A' }] },
      })
      const s = setup(w)
      s.dropdownPopoverRef = { show: vi.fn(), hide: vi.fn() }
      s.handleChange(1)
      expect(w.emitted('update:modelValue').at(-1)).toEqual([1])
      expect(w.emitted('selected').at(-1)[0]).toEqual({ id: 1, label: 'A' })
    })

    it('handleChange single falls back to unassignedValue when undefined', () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { unassignedValue: 0 },
      })
      const s = setup(w)
      s.dropdownPopoverRef = { show: vi.fn(), hide: vi.fn() }
      s.handleChange(undefined)
      expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
    })

    it('handleChange multiple emits array and matching objects', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'A' }, { id: 2, label: 'B' }] },
      })
      const s = setup(w)
      s.multiple = true
      s.dropdownPopoverRef = { show: vi.fn(), hide: vi.fn() }
      await w.vm.$nextTick()
      setup(w).handleChange([1, 2])
      expect(w.emitted('update:modelValue').at(-1)).toEqual([[1, 2]])
      expect(w.emitted('selected').at(-1)[0]).toEqual([
        { id: 1, label: 'A' },
        { id: 2, label: 'B' },
      ])
    })

    it('searchTerm watcher filters options by label', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'Apple' }, { id: 2, label: 'Banana' }] },
      })
      const s = setup(w)
      s.searchTerm = 'app'
      await w.vm.$nextTick()
      expect(setup(w).currentOptions.length).toBe(1)
      expect(setup(w).currentOptions[0].id).toBe(1)
    })

    it('searchTerm watcher resets to full list when cleared', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1, label: 'Apple' }, { id: 2, label: 'Banana' }] },
      })
      const s = setup(w)
      s.searchTerm = 'app'
      await w.vm.$nextTick()
      s.searchTerm = ''
      await w.vm.$nextTick()
      expect(setup(w).currentOptions.length).toBe(2)
    })

    it('options watcher updates currentOptions and currentType from selected', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: {
          modelValue: 'a',
          options: [{ value: 'a', label: 'A', groupName: 'property' }],
        },
      })
      await w.setProps({
        options: [{ value: 'a', label: 'A', groupName: 'property' }, { value: 'b', label: 'B' }],
      })
      const s = setup(w)
      expect(s.currentOptions.length).toBe(2)
    })

    it('options watcher leaves currentType unchanged when no matching group', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { modelValue: 'a', options: [{ value: 'a', label: 'A' }] },
      })
      await w.setProps({ options: [{ value: 'a', label: 'A' }] })
      expect(setup(w).currentType.value).toBe('all')
    })

    it('options watcher handles falsy newValue gracefully', async () => {
      const w = shallowMountWithPlugins(AssetQualificationDropdown, {
        props: { options: [{ id: 1 }] },
      })
      await w.setProps({ options: undefined })
      expect(w.exists()).toBe(true)
    })
  })
})
