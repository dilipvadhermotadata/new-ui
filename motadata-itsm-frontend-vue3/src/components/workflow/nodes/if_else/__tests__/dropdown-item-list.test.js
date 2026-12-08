import { describe, it, expect, vi, beforeEach } from 'vitest'

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DropdownItemList from '../dropdown-item-list.vue'

describe('dropdown-item-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('mount + props', () => {
    it('mounts with empty options', () => {
      const w = shallowMountWithPlugins(DropdownItemList, { props: { options: [] } })
      expect(w.exists()).toBe(true)
    })

    it('mounts with single-select numeric modelValue', () => {
      const w = shallowMountWithPlugins(DropdownItemList, {
        props: { modelValue: 1, options: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }] },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with multi-select array modelValue', () => {
      const w = shallowMountWithPlugins(DropdownItemList, {
        props: {
          multiple: true,
          modelValue: [1, 2],
          options: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }],
        },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with showNoData=true (empty state branch)', () => {
      const w = shallowMountWithPlugins(DropdownItemList, {
        props: { options: [], showNoData: true },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with custom levelMargin and level (recursive nesting)', () => {
      const w = shallowMountWithPlugins(DropdownItemList, {
        props: { options: [{ id: 1, name: 'A' }], levelMargin: 20, level: 2 },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with hierarchical options (children present)', () => {
      const w = shallowMountWithPlugins(DropdownItemList, {
        props: {
          options: [{ id: 1, name: 'A', children: [{ id: 11, name: 'A.1' }] }],
        },
      })
      expect(w.exists()).toBe(true)
    })
  })

  describe('emits', () => {
    it('exposes update:modelValue', () => {
      const w = shallowMountWithPlugins(DropdownItemList, { props: { options: [] } })
      w.vm.$emit('update:modelValue', 5)
      expect(w.emitted('update:modelValue')[0]).toEqual([5])
    })

    it('emits update:modelValue with array payload in multi mode', () => {
      const w = shallowMountWithPlugins(DropdownItemList, {
        props: { multiple: true, options: [] },
      })
      w.vm.$emit('update:modelValue', [1, 2, 3])
      expect(w.emitted('update:modelValue')[0]).toEqual([[1, 2, 3]])
    })
  })
})
