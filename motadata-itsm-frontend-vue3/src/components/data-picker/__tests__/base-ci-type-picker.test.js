import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Reactive store ref so tests can simulate the store populating AFTER mount
// (the cold page-load race). `__ciTypesRef` is an extra mock export used only
// by this test file to drive that transition.
vi.mock('@state/ci-type/helpers', async () => {
  const { ref: vueRef } = await import('vue')
  const ciTypesRef = vueRef([])
  return {
    useCiTypeComputed: vi.fn(() => ({
      ciTypes: ciTypesRef,
    })),
    __ciTypesRef: ciTypesRef,
  }
})

vi.mock('@data/recursive', () => ({
  // Pass-through so `options` reflects the store contents and the mandatory
  // default-selection logic can find a match by systemName.
  flattenRecursive: vi.fn((x) => (Array.isArray(x) ? x : [])),
  buildHierarchy: vi.fn((x) => (Array.isArray(x) ? x : [])),
  // A numeric availableCiType is looked up by id and must report
  // "not found" so the picker can collapse the tree to nothing.
  findValueObject: vi.fn((list, value) => {
    const items = Array.isArray(list) ? list : []
    if (typeof value === 'number') {
      return items.find((o) => o && o.id === value)
    }
    return items.find((o) => o && o.systemName === value) || { children: [] }
  }),
}))

vi.mock('../../data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@modules/asset-management/api/asset-type-api', () => ({
  searchAssetTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key) => key),
    tc: vi.fn((key) => key),
  })),
}))

vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: {
    name: 'CutomIcon',
    template: '<span class="stub-CutomIcon" />',
    props: ['name', 'size'],
  },
}))

import BaseCITypePicker from '../_base-ci-type-picker.vue'
import { __ciTypesRef } from '@state/ci-type/helpers'

const FlotoTreePickerStub = {
  name: 'FlotoTreePicker',
  template:
    '<div class="stub-FlotoTreePicker"><slot /><slot name="trigger" /><slot name="item" :item="{ systemName: \'test\' }" :select="() => {}" /></div>',
  props: ['options', 'value', 'searchable', 'placeholder', 'unassignedValue', 'multiple'],
  emits: ['blur', 'update:model-value', 'change', 'selected'],
}

const mountComponent = (opts = {}) =>
  shallowMount(BaseCITypePicker, {
    ...opts,
    props: {
      ...(opts.props || {}),
    },
    global: {
      ...opts.global,
      stubs: {
        FlotoTreePicker: FlotoTreePickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoCITypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Reset the simulated store to empty before each test
    __ciTypesRef.value = []
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoTreePicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.exists()).toBe(true)
  })

  it('falls back to the translated select placeholder', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('placeholder')).toBe('select')
  })

  it('prefers an explicit placeholder over the translated default', () => {
    const wrapper = mountComponent({ props: { placeholder: 'Pick a CI type' } })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('placeholder')).toBe('Pick a CI type')
  })

  it('passes multiple prop', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('passes unassignedValue (default 0)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    expect(picker.props('unassignedValue')).toBe(0)
  })

  it('emits update:modelValue when FlotoTreePicker emits update:model-value', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    picker.vm.$emit('update:model-value', 5)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([5])
  })

  it('emits blur when FlotoTreePicker emits blur', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    picker.vm.$emit('blur')
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('parses string modelValue to number', () => {
    const wrapper = mountComponent({ props: { modelValue: '42' } })
    const picker = wrapper.findComponent({ name: 'FlotoTreePicker' })
    // parsedValue converts string '42' to number 42
    expect(picker.props('value')).toBe(42)
  })

  describe('mandatory default selection on async store load', () => {
    const serverType = { id: 7, systemName: 'Server', order: 1, archived: false }

    it('selects the mandatory default once the store populates AFTER mount (cold refresh)', async () => {
      // Store is empty at mount, mimicking a hard page refresh where the
      // CI-type store has not finished loading yet.
      const wrapper = mountComponent({ props: { mandatory: true, systemName: 'Server' } })
      await flushPromises()
      // Bug repro: with an empty store at mount, nothing is selected yet.
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()

      // Store finishes loading after the picker mounted.
      __ciTypesRef.value = [serverType]
      await flushPromises()

      // Fix: the default must now be applied so downstream support-data APIs
      // receive a valid ciType instead of producing "No Data Found".
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toBe(7)
    })

    it('selects the mandatory default at mount when the store is already warm', async () => {
      __ciTypesRef.value = [serverType]
      const wrapper = mountComponent({ props: { mandatory: true, systemName: 'Server' } })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toBe(7)
    })

    it('does not override an existing value when the store populates late', async () => {
      const wrapper = mountComponent({
        props: { mandatory: true, systemName: 'Server', modelValue: 99 },
      })
      await flushPromises()
      __ciTypesRef.value = [serverType]
      await flushPromises()
      // A value is already set, so the late store load must not re-select.
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('does not auto-select when not mandatory even if the store loads late', async () => {
      const wrapper = mountComponent({ props: { mandatory: false, systemName: 'Server' } })
      await flushPromises()
      __ciTypesRef.value = [serverType]
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('does not override an explicit 0 (unassigned) value when the store loads late', async () => {
      // 0 is the unassigned sentinel but a legitimate, intentional selection —
      // the mandatory default must not clobber it.
      const wrapper = mountComponent({
        props: { mandatory: true, systemName: 'Server', modelValue: 0 },
      })
      await flushPromises()
      __ciTypesRef.value = [serverType]
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })
  })

  // ── availableCiType by id ──
  describe('availableCiType as a numeric id', () => {
    const serverType = { id: 7, systemName: 'Server', order: 1, archived: false }
    const workstationType = { id: 8, systemName: 'Workstation', order: 2, archived: false }

    it('keeps the whole tree when no available type is given', () => {
      __ciTypesRef.value = [serverType, workstationType]
      const wrapper = mountComponent()
      expect(wrapper.vm.$.setupState.options.map((o) => o.id).filter(Boolean)).toEqual([7, 8])
    })

    it('narrows the tree to the given CI type id', () => {
      __ciTypesRef.value = [serverType, workstationType]
      const wrapper = mountComponent({ props: { availableCiType: 8 } })
      expect(wrapper.vm.$.setupState.options.map((o) => o.id)).toEqual([8])
    })

    // Report/widget models hand the id down as a route- or form-sourced string;
    // findValueObject compares with === so it has to be coerced before lookup.
    it('accepts a string CI type id', () => {
      __ciTypesRef.value = [serverType, workstationType]
      const wrapper = mountComponent({ props: { availableCiType: '7' } })
      expect(wrapper.vm.$.setupState.options.map((o) => o.id)).toEqual([7])
    })

    it('yields no options when the CI type id is not available', () => {
      __ciTypesRef.value = [serverType, workstationType]
      const wrapper = mountComponent({ props: { availableCiType: 999 } })
      expect(wrapper.vm.$.setupState.options).toEqual([])
    })

    it('keeps the children of the selected CI type', () => {
      const withChildren = {
        id: 8,
        systemName: 'Workstation',
        order: 2,
        archived: false,
        children: [{ id: 9, systemName: 'Laptop', order: 1, archived: false }],
      }
      __ciTypesRef.value = [serverType, withChildren]
      const wrapper = mountComponent({ props: { availableCiType: 8 } })
      const [root] = wrapper.vm.$.setupState.options
      expect(root.id).toBe(8)
      expect(root.children.map((c) => c.id)).toEqual([9])
    })

    it('still resolves a system name, so existing callers are unaffected', () => {
      __ciTypesRef.value = [serverType, workstationType]
      const wrapper = mountComponent({ props: { availableCiType: 'Workstation' } })
      expect(wrapper.vm.$.setupState.options.map((o) => o.id)).toEqual([8])
    })
  })
})
