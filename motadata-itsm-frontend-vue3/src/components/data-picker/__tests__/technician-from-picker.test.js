import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', RELEASE: 'release' },
}))

import TechnicianFromPicker from '../technician-from-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'disabled', 'placeholder'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}) =>
  shallowMount(TechnicianFromPicker, {
    props,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (w) => w.findComponent(DropdownStub)

describe('TechnicianFromPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named TechnicianFromPicker', () => {
      expect(TechnicianFromPicker.name).toBe('TechnicianFromPicker')
    })

    it('defaults disabled to false and forwards an explicit true', () => {
      expect(dropdownOf(factory()).props('disabled')).toBe(false)
      expect(dropdownOf(factory({ disabled: true })).props('disabled')).toBe(true)
    })

    it('passes the placeholder through', () => {
      expect(dropdownOf(factory({ placeholder: 'pick_one' })).props('placeholder')).toBe('pick_one')
    })

    it('forwards the model value down', () => {
      expect(dropdownOf(factory({ modelValue: 'changeManager' })).props('modelValue')).toBe(
        'changeManager'
      )
    })
  })

  describe('options for the change module', () => {
    it('offers the three change roles by default', () => {
      expect(
        dropdownOf(factory())
          .props('options')
          .map((o) => o.key)
      ).toEqual(['changeImplementor', 'changeManager', 'changeReviewer'])
    })

    it('labels them with translation keys', () => {
      expect(
        dropdownOf(factory())
          .props('options')
          .map((o) => o.text)
      ).toEqual(['change_implementer', 'change_manager', 'change_reviewer'])
    })

    it('uses the change roles for an explicit change module', () => {
      expect(dropdownOf(factory({ moduleName: 'change' })).props('options')).toHaveLength(3)
    })

    it('falls back to the change roles for an unknown module', () => {
      expect(dropdownOf(factory({ moduleName: 'nonsense' })).props('options')).toHaveLength(3)
    })
  })

  describe('options for the release module', () => {
    it('offers the four release roles', () => {
      const options = dropdownOf(factory({ moduleName: 'release' })).props('options')
      expect(options.map((o) => o.key)).toEqual([
        'releaseEngineer',
        'releaseManager',
        'qaManager',
        'releaseReviewer',
      ])
    })

    it('labels them with translation keys', () => {
      const options = dropdownOf(factory({ moduleName: 'release' })).props('options')
      expect(options.map((o) => o.text)).toEqual([
        'release_engineer',
        'release_manager',
        'release_qa_manager',
        'release_reviewer',
      ])
    })

    it('swaps the option set when the module changes', async () => {
      const wrapper = factory({ moduleName: 'change' })
      expect(dropdownOf(wrapper).props('options')).toHaveLength(3)
      await wrapper.setProps({ moduleName: 'release' })
      expect(dropdownOf(wrapper).props('options')).toHaveLength(4)
    })
  })

  describe('option isolation', () => {
    it('hands out a deep clone so a consumer cannot mutate the source list', () => {
      const wrapper = factory()
      const options = dropdownOf(wrapper).props('options')
      options[0].text = 'mutated'
      expect(dropdownOf(factory()).props('options')[0].text).toBe('change_implementer')
    })
  })

  describe('selection', () => {
    it('emits both update:modelValue and change on selection', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('update:modelValue', 'changeManager')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['changeManager'])
      expect(wrapper.emitted('change')[0]).toEqual(['changeManager'])
    })

    it('forwards a cleared value unchanged', async () => {
      const wrapper = factory({ modelValue: 'changeManager' })
      dropdownOf(wrapper).vm.$emit('update:modelValue', null)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([null])
      expect(wrapper.emitted('change')[0]).toEqual([null])
    })
  })
})
