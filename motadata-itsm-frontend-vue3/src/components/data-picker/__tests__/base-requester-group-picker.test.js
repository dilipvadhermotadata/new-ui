import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRequesterGroupsOptions = {
  value: [
    { key: 1, text: 'Group 1' },
    { key: 2, text: 'Group 2' },
    { key: 3, text: 'Group 3' },
  ],
}

const mockLoadRequesterGroups = vi.fn().mockResolvedValue(undefined)

vi.mock('@/state/user-group', () => ({
  useUserGroupComputed: vi.fn(() => ({
    requesterGroupsOptions: mockRequesterGroupsOptions,
  })),
  useUserGroupMethods: vi.fn(() => ({
    fetchRequesterGroups: mockLoadRequesterGroups,
  })),
}))

const mockGetGroupsApi = vi.fn().mockResolvedValue({ items: [] })

vi.mock('@/modules/user-groups/user-groups-api', () => ({
  getGroupsApi: (...args) => mockGetGroupsApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, values, type, source) => ({
    field,
    op,
    values,
    type,
    source,
  })),
}))

import RequesterGroupPicker from '../_base-requester-group-picker.vue'

describe('FlotoRequesterGroupPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(RequesterGroupPicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: ['modelValue', 'options', 'unassignedValue', 'searchable', 'overlayClassName'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('loads requester groups on mount', () => {
    factory()
    expect(mockLoadRequesterGroups).toHaveBeenCalledTimes(1)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('modelValue')).toBeUndefined()
    expect(wrapper.props('searchable')).toBe(true)
    expect(wrapper.props('overlayClassName')).toBe('picker-overlay wide-picker-overlay')
  })

  it('passes options from store to FlotoDropdownPicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options).toHaveLength(3)
    expect(options[0]).toEqual({ key: 1, text: 'Group 1' })
  })

  it('passes overlayClassName to FlotoDropdownPicker', () => {
    const wrapper = factory({ overlayClassName: 'custom-class' })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('overlayClassName')).toBe('custom-class')
  })

  it('emits change when FlotoDropdownPicker emits change', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('change', 2)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([2])
  })

  it('emits update:modelValue when FlotoDropdownPicker emits update', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:modelValue', 3)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([3])
  })

  it('watches modelValue and fetches missing groups', async () => {
    mockGetGroupsApi.mockResolvedValue({
      items: [{ id: 99, name: 'Archived Group', archived: true, disabled: false }],
    })
    const wrapper = factory({ modelValue: 99 })
    await flushPromises()
    // The watcher should trigger fetch for missing id 99
    expect(mockGetGroupsApi).toHaveBeenCalledWith(
      'requester',
      expect.objectContaining({
        quals: expect.any(Array),
      }),
      undefined,
      undefined,
      { archived: true }
    )
  })

  it('does not fetch when modelValue is in existing options', async () => {
    const wrapper = factory({ modelValue: 1 })
    await flushPromises()
    expect(mockGetGroupsApi).not.toHaveBeenCalled()
  })

  it('appends fetched archived options to options list', async () => {
    mockGetGroupsApi.mockResolvedValue({
      items: [{ id: 99, name: 'Archived Group', archived: true, disabled: false }],
    })
    const wrapper = factory({ modelValue: 99 })
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    const archivedGroup = options.find((o) => o.key === 99)
    expect(archivedGroup).toBeTruthy()
    expect(archivedGroup.text).toBe('Archived Group')
    expect(archivedGroup.disabled).toBe(true)
  })

  it('passes searchable prop to FlotoDropdownPicker', () => {
    const wrapper = factory({ searchable: false })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(false)
  })
})

// TFS-50965: an extra option picked after mount re-fires the value watcher, where
// getCurrentInstance() was null, so it read as missing and was fetched.
describe('FlotoRequesterGroupPicker — an extra option picked after mount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('is not fetched as a missing group', async () => {
    const w = shallowMount(RequesterGroupPicker, {
      props: { modelValue: [1] },
      attrs: { 'additional-options': [{ key: -1, text: 'Any' }] },
    })
    await flushPromises()

    await w.setProps({ modelValue: [1, -1] })
    await flushPromises()

    expect(mockGetGroupsApi).not.toHaveBeenCalled()
  })
})
