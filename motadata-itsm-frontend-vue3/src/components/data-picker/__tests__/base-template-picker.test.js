import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetTemplatesApi = vi.fn().mockResolvedValue({
  items: [
    { id: 1, name: 'Template 1' },
    { id: 2, name: 'Template 2', text: 'Custom Text' },
  ],
})

vi.mock('@/modules/template/templates-api', () => ({
  getTemplatesApi: (...args) => mockGetTemplatesApi(...args),
}))

import TemplatePicker from '../_base-template-picker.vue'

describe('FlotoTemplatePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTemplatesApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Template 1' },
        { id: 2, name: 'Template 2', text: 'Custom Text' },
      ],
    })
  })

  const factory = (props = {}) =>
    shallowMount(TemplatePicker, {
      props: { moduleName: 'request', ...props },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: ['searchable', 'options', 'unassignedValue', 'overlayClassName'],
          },
        },
      },
    })

  it('renders without errors', async () => {
    const wrapper = factory()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('searchable')).toBe(true)
    expect(wrapper.props('overlayClassName')).toBe('picker-overlay wide-picker-overlay')
  })

  it('calls getTemplatesApi on mount with correct params', async () => {
    factory({ moduleName: 'incident' })
    await flushPromises()
    expect(mockGetTemplatesApi).toHaveBeenCalledWith(
      { moduleName: 'incident', filter: { enabled: true }, transform: false },
      1000,
      0
    )
  })

  it('maps API items with key=id and text fallback to name', async () => {
    const wrapper = factory()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options).toHaveLength(2)
    expect(options[0]).toMatchObject({ key: 1, text: 'Template 1' })
    expect(options[1]).toMatchObject({ key: 2, text: 'Custom Text' })
  })

  it('handleChange emits change and templateSelected with matched item', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleChange(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([1])
    expect(wrapper.emitted('templateSelected')).toBeTruthy()
    expect(wrapper.emitted('templateSelected')[0][0]).toMatchObject({ id: 1 })
  })

  it('handleChange emits templateSelected(null) when no match', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleChange(999)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('templateSelected')[0]).toEqual([null])
  })

  it('handleUpdate emits update:modelValue and templateSelected', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleUpdate(2)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
    expect(wrapper.emitted('templateSelected')[0][0]).toMatchObject({ id: 2 })
  })

  it('handleUpdate emits templateSelected(null) for empty value', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleUpdate(0)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('templateSelected')[0]).toEqual([null])
  })

  it('handles API error gracefully', async () => {
    mockGetTemplatesApi.mockRejectedValue(new Error('API Error'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = factory()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toEqual([])
    consoleSpy.mockRestore()
  })
})
