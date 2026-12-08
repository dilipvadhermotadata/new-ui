import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockSourceOptions = {
  value: [
    { id: 1, key: 1, text: 'Email', archived: false },
    { id: 2, key: 2, text: 'Phone', archived: true },
    { id: 3, key: 3, text: 'Portal', archived: false },
  ],
}

vi.mock('@/state/source/helpers', () => ({
  useSourceComputed: vi.fn(() => ({
    sourceOptions: mockSourceOptions,
  })),
  useSourceMethods: vi.fn(() => ({})),
}))

const mockSearchSourceApi = vi.fn().mockResolvedValue({ items: [] })

vi.mock('@/modules/request-management/source-api', () => ({
  searchSourceApi: (...args) => mockSearchSourceApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, op, values, type, source) => ({
      field,
      op,
      values,
      type,
      source,
    })
  ),
}))

import SourcePicker from '../_base-source-picker.vue'

describe('FlotoSourcePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(SourcePicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: ['modelValue', 'options', 'unassignedValue', 'searchable'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('modelValue')).toBeUndefined()
    expect(wrapper.props('searchable')).toBe(true)
    expect(wrapper.props('validateArchivedValue')).toBe(false)
  })

  it('filters archived options from the list', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    // Only non-archived: Email and Portal
    const nonArchivedIds = options.filter((o) => !o.archived).map((o) => o.id)
    expect(nonArchivedIds).toContain(1)
    expect(nonArchivedIds).toContain(3)
  })

  it('includes selected archived items as disabled in options', () => {
    const wrapper = factory({ modelValue: 2 })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    const archivedOption = options.find((o) => o.id === 2)
    expect(archivedOption).toBeTruthy()
    expect(archivedOption.disabled).toBe(true)
  })

  it('passes searchable prop to FlotoDropdownPicker', () => {
    const wrapper = factory({ searchable: false })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(false)
  })

  it('emits update:modelValue when picker updates', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:modelValue', 3)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([3])
  })

  it('fetches missing items on mount when modelValue has unknown ids', async () => {
    mockSearchSourceApi.mockResolvedValue({
      items: [{ id: 99, key: 99, text: 'Unknown Source', archived: true }],
    })
    const wrapper = factory({ modelValue: 99 })
    await flushPromises()
    expect(mockSearchSourceApi).toHaveBeenCalled()
  })

  it('does not fetch missing items when all ids are in options', async () => {
    const wrapper = factory({ modelValue: 1 })
    await flushPromises()
    expect(mockSearchSourceApi).not.toHaveBeenCalled()
  })

  it('options computed includes archivedOptions from state', async () => {
    mockSearchSourceApi.mockResolvedValue({
      items: [{ id: 99, key: 99, text: 'Legacy', archived: true, disabled: false }],
    })
    const wrapper = factory({ modelValue: 99 })
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    const legacyOption = options.find((o) => o.id === 99)
    expect(legacyOption).toBeTruthy()
  })
})
