import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@components/DropdownTrigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    template: '<div />',
    props: ['toggle', 'selectedItem', 'placeholder'],
  },
}))

vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, term, key) =>
    list.filter((item) =>
      String(item[key] || '')
        .toLowerCase()
        .includes(term.toLowerCase())
    )
  ),
}))

import QualificationInputDropdown from '../qualification-input-dropdown.vue'

const sampleOptions = [
  { groupName: 'request_fields', value: 'status', label: 'Status' },
  { groupName: 'request_fields', value: 'priority', label: 'Priority' },
  { groupName: 'change_fields', value: 'category', label: 'Category' },
]

describe('QualificationInputDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) =>
    shallowMountWithPlugins(QualificationInputDropdown, {
      props: { options: sampleOptions, ...props },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // Improvement 50439: the archived label reaches the trigger as its placeholder.
  it.each([
    ['Cost centre (Archived)', 'Cost centre (Archived)'],
    [undefined, 'select'],
  ])('shows placeholder %s as %s', (placeholder, expected) => {
    const wrapper = shallowMountWithPlugins(QualificationInputDropdown, {
      props: { options: sampleOptions, placeholder },
      global: {
        stubs: { FlotoScrollDropdown: { template: '<div><slot name="trigger" /></div>' } },
      },
    })
    expect(wrapper.findComponent({ name: 'DropdownTrigger' }).props('placeholder')).toBe(expected)
  })

  describe('formatedOptions computed', () => {
    it('maps each option value to groupName$#$value format', () => {
      const wrapper = mountComponent()
      const formatted = wrapper.vm.formatedOptions
      expect(formatted).toHaveLength(3)
      expect(formatted[0].value).toBe('request_fields$#$status')
      expect(formatted[1].value).toBe('request_fields$#$priority')
      expect(formatted[2].value).toBe('change_fields$#$category')
    })

    it('preserves other fields (groupName, label) on each option', () => {
      const wrapper = mountComponent()
      const formatted = wrapper.vm.formatedOptions
      expect(formatted[0].groupName).toBe('request_fields')
      expect(formatted[0].label).toBe('Status')
    })
  })

  describe('groupedOptions computed', () => {
    it('groups formatedOptions by groupName', () => {
      const wrapper = mountComponent()
      const grouped = wrapper.vm.groupedOptions
      expect(Object.keys(grouped)).toContain('request_fields')
      expect(Object.keys(grouped)).toContain('change_fields')
      expect(grouped['request_fields']).toHaveLength(2)
      expect(grouped['change_fields']).toHaveLength(1)
    })

    it('returns all groups when searchTerm is empty', () => {
      const wrapper = mountComponent()
      const grouped = wrapper.vm.groupedOptions
      expect(Object.keys(grouped).length).toBe(2)
    })
  })

  describe('selectedItem computed', () => {
    it('returns undefined when value prop is undefined', () => {
      const wrapper = mountComponent({ value: undefined })
      expect(wrapper.vm.selectedItem).toBeUndefined()
    })

    it('returns undefined when value has no qualContext', () => {
      const wrapper = mountComponent({ value: {} })
      expect(wrapper.vm.selectedItem).toBeUndefined()
    })

    it('finds matching formated option and returns it with text', () => {
      const wrapper = mountComponent({
        value: { qualContext: 'request_fields', qualification: 'status' },
      })
      const selected = wrapper.vm.selectedItem
      expect(selected).toBeDefined()
      expect(selected.value).toBe('request_fields$#$status')
      expect(selected.label).toBe('Status')
      // tc('request') = 'request' (identity), _fields stripped → 'request'
      expect(selected.text).toBe('request - Status')
    })

    it('returns undefined text portion when no matching option found', () => {
      const wrapper = mountComponent({
        value: { qualContext: 'request_fields', qualification: 'nonexistent' },
      })
      const selected = wrapper.vm.selectedItem
      // option is undefined so returns empty spread {}
      expect(selected).toBeDefined()
      expect(selected.text).toBeUndefined()
    })

    it('returns undefined when options array is empty', () => {
      const wrapper = shallowMountWithPlugins(QualificationInputDropdown, {
        props: {
          options: [],
          value: { qualContext: 'request_fields', qualification: 'status' },
        },
      })
      expect(wrapper.vm.selectedItem).toBeUndefined()
    })
  })

  describe('handleChange', () => {
    it('emits change with parsed qualContext and qualification when value is a string', async () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange('ctx$#$qual')
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0][0]).toEqual({
        qualContext: 'ctx',
        qualification: 'qual',
      })
    })

    it('emits change with request_fields context and status qualification', async () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange('request_fields$#$status')
      expect(wrapper.emitted('change')[0][0]).toEqual({
        qualContext: 'request_fields',
        qualification: 'status',
      })
    })

    it('emits change with undefined when called with undefined', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange(undefined)
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0][0]).toBeUndefined()
    })

    it('does not emit change with object when value is undefined', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleChange(undefined)
      expect(wrapper.emitted('change')[0][0]).not.toEqual(
        expect.objectContaining({ qualContext: expect.anything() })
      )
    })
  })
})
