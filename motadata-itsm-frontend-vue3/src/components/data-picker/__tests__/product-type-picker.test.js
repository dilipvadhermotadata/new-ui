import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Real refs, not plain { value } objects -- the source reads these through a
// computed, and a plain object would quietly break any reactive path.
const { refs, fetchProductTypes } = vi.hoisted(() => ({
  refs: {},
  fetchProductTypes: vi.fn(),
}))

vi.mock('@/state/product-type', async () => {
  const { ref } = await import('vue')
  refs.productTypeOptions = ref([])
  refs.isProductTypeLoaded = ref(false)
  return {
    useProductTypeComputed: vi.fn(() => refs),
    useProductTypeMethods: vi.fn(() => ({ fetchProductTypes })),
  }
})

const productTypeOptions = {
  get value() {
    return refs.productTypeOptions.value
  },
  set value(v) {
    refs.productTypeOptions.value = v
  },
}
const isProductTypeLoaded = {
  get value() {
    return refs.isProductTypeLoaded.value
  },
  set value(v) {
    refs.isProductTypeLoaded.value = v
  },
}

import ProductTypePicker from '../product-type-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['options', 'unassignedValue', 'searchable'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}) =>
  shallowMount(ProductTypePicker, {
    props,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

describe('FlotoProductTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    productTypeOptions.value = []
    isProductTypeLoaded.value = false
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named FlotoProductTypePicker', () => {
      expect(ProductTypePicker.name).toBe('FlotoProductTypePicker')
    })

    it('renders a dropdown picker', () => {
      expect(factory().findComponent(DropdownStub).exists()).toBe(true)
    })
  })

  describe('props passed to the dropdown', () => {
    it('passes the store options through', () => {
      productTypeOptions.value = [{ id: 1, key: 1, text: 'Laptop' }]
      expect(factory().findComponent(DropdownStub).props('options')).toEqual([
        { id: 1, key: 1, text: 'Laptop' },
      ])
    })

    it('passes an empty option list when the store has none', () => {
      expect(factory().findComponent(DropdownStub).props('options')).toEqual([])
    })

    it('uses 0 as the unassigned value', () => {
      expect(factory().findComponent(DropdownStub).props('unassignedValue')).toBe(0)
    })

    it('defaults searchable to true', () => {
      expect(factory().findComponent(DropdownStub).props('searchable')).toBe(true)
    })

    it('forwards an explicit searchable of false', () => {
      expect(factory({ searchable: false }).findComponent(DropdownStub).props('searchable')).toBe(
        false
      )
    })
  })

  describe('fetching on mount', () => {
    it('fetches product types when the store is not loaded', () => {
      isProductTypeLoaded.value = false
      factory()
      expect(fetchProductTypes).toHaveBeenCalledTimes(1)
    })

    it('does not fetch when the store is already loaded', () => {
      isProductTypeLoaded.value = true
      factory()
      expect(fetchProductTypes).not.toHaveBeenCalled()
    })
  })

  describe('resetting a value that is no longer available', () => {
    it('emits change with the unassigned value when the value is missing', () => {
      productTypeOptions.value = [{ id: 1, key: 1 }]
      const wrapper = factory({ value: 99 })
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0]).toEqual([0])
    })

    it('does not emit when the value matches an option key', () => {
      productTypeOptions.value = [{ id: 1, key: 5 }]
      expect(factory({ value: 5 }).emitted('change')).toBeUndefined()
    })

    it('falls back to matching an option id when no key is present', () => {
      productTypeOptions.value = [{ id: 7 }]
      expect(factory({ value: 7 }).emitted('change')).toBeUndefined()
    })

    it('does not emit when no value is given', () => {
      productTypeOptions.value = [{ id: 1, key: 1 }]
      expect(factory().emitted('change')).toBeUndefined()
    })

    it('treats a value of 0 as no value and does not emit', () => {
      productTypeOptions.value = [{ id: 1, key: 1 }]
      expect(factory({ value: 0 }).emitted('change')).toBeUndefined()
    })

    it('accepts an array value and emits once if any entry is missing', () => {
      productTypeOptions.value = [{ id: 1, key: 1 }]
      const wrapper = factory({ value: [1, 42] })
      expect(wrapper.emitted('change')).toHaveLength(1)
      expect(wrapper.emitted('change')[0]).toEqual([0])
    })

    it('does not emit when every entry of an array value is available', () => {
      productTypeOptions.value = [
        { id: 1, key: 1 },
        { id: 2, key: 2 },
      ]
      expect(factory({ value: [1, 2] }).emitted('change')).toBeUndefined()
    })

    it('emits when the option list is empty but a value is set', () => {
      productTypeOptions.value = []
      expect(factory({ value: 3 }).emitted('change')[0]).toEqual([0])
    })

    it('accepts a string value', () => {
      productTypeOptions.value = [{ id: 'a', key: 'a' }]
      expect(factory({ value: 'a' }).emitted('change')).toBeUndefined()
      expect(factory({ value: 'b' }).emitted('change')[0]).toEqual([0])
    })
  })
})
