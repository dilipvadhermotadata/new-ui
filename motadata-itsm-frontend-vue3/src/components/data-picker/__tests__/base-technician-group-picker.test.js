import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/preference', () => ({
  usePreferenceStore: vi.fn(() => ({
    preferenceStore: { theme: 'light' },
  })),
}))

vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupComputed: vi.fn(() => ({
    technicianGroupsOptions: {
      value: [
        { key: 0, id: 0, text: 'Unassigned' },
        { key: 1, id: 1, text: 'Tech Group 1' },
        { key: 2, id: 2, text: 'Tech Group 2' },
      ],
    },
  })),
}))

vi.mock('@modules/user-groups/user-groups-api', () => ({
  getGroupsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key) => key),
    tc: vi.fn((key) => key),
  })),
}))

import TechnicianGroupPicker from '../_base-technician-group-picker.vue'

describe('FlotoTechnicianGroupPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(TechnicianGroupPicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: [
              'modelValue',
              'options',
              'disabled',
              'size',
              'multiple',
              'asInput',
              'searchable',
              'isLargeDataSet',
              'overlayClassName',
            ],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes searchable prop (default true)', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(true)
  })

  it('passes disabled prop', () => {
    const wrapper = factory({ disabled: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('disabled')).toBe(true)
  })

  it('passes multiple prop', () => {
    const wrapper = factory({ multiple: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('emits update:modelValue on handleChange via FlotoDropdownPicker', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:model-value', 2)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('emits blur on handleChange', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:model-value', 2)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('disables key=0 options when mandatorySelection is true', () => {
    const wrapper = factory({ mandatorySelection: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    const unassigned = options.find((o) => o.key === 0)
    expect(unassigned.disabled).toBe(true)
    const group1 = options.find((o) => o.key === 1)
    expect(group1.disabled).toBeUndefined()
  })
})
