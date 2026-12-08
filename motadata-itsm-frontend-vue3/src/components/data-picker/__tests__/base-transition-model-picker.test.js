import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/change-model/change-model-api', () => ({
  getChangeModelsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import { getChangeModelsApi } from '@/modules/change-model/change-model-api'
import FlotoTransitionModelPicker from '../_base-transition-model-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'searchable', 'overlayClassName', 'unassignedValue'],
  emits: ['change', 'update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoTransitionModelPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoTransitionModelPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getChangeModelsApi.mockResolvedValue({ items: [] })
  })

  it('renders without errors', () => {
    const wrapper = mountComponent({ props: { moduleName: 'change' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getChangeModelsApi on mount', async () => {
    mountComponent({ props: { moduleName: 'change' } })
    await flushPromises()
    expect(getChangeModelsApi).toHaveBeenCalledTimes(1)
  })

  it('passes moduleName to API params', async () => {
    mountComponent({ props: { moduleName: 'change' } })
    await flushPromises()
    expect(getChangeModelsApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'change', transform: false })
    )
  })

  it('includes parentId when serviceCatalogId is provided', async () => {
    mountComponent({ props: { moduleName: 'change', serviceCatalogId: 42 } })
    await flushPromises()
    expect(getChangeModelsApi).toHaveBeenCalledWith(
      expect.objectContaining({ parentId: 42 })
    )
  })

  it('maps API items to options with key=id', async () => {
    getChangeModelsApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Model A' },
        { id: 2, name: 'Model B' },
      ],
    })
    const wrapper = mountComponent({ props: { moduleName: 'change' } })
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options).toHaveLength(2)
    expect(options[0].key).toBe(1)
    expect(options[1].key).toBe(2)
  })

  it('emits change event', async () => {
    const wrapper = mountComponent({ props: { moduleName: 'change' } })
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('change', 5)
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([5])
  })

  it('emits update:modelValue event', async () => {
    const wrapper = mountComponent({ props: { moduleName: 'change' } })
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 10)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([10])
  })

  it('has correct default props', async () => {
    const wrapper = mountComponent({ props: { moduleName: 'change' } })
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(true)
    expect(picker.props('overlayClassName')).toBe(
      'picker-overlay wide-picker-overlay'
    )
    expect(picker.props('unassignedValue')).toBe(0)
  })
})
