import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetTargetEnvironmentsApi = vi.fn().mockResolvedValue({
  items: [
    { id: 1, name: 'Production', archived: false },
    { id: 2, name: 'Staging', archived: false },
  ],
})

vi.mock('@modules/change-management/change-management-api', () => ({
  getTargetEnvironmentsApi: (...args) => mockGetTargetEnvironmentsApi(...args),
}))

import TargetEnvironmentPicker from '../_base-target-environment-picker.vue'

describe('FlotoTargetEnvironmentPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTargetEnvironmentsApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Production', archived: false },
        { id: 2, name: 'Staging', archived: false },
      ],
    })
  })

  const factory = (props = {}) =>
    shallowMount(TargetEnvironmentPicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: [
              'modelValue',
              'searchFn',
              'disabled',
              'multiple',
              'validateArchivedValue',
              'transformOptionsFn',
            ],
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
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('validateArchivedValue')).toBe(false)
    expect(wrapper.props('multiple')).toBe(false)
  })

  it('passes disabled prop to FlotoDropdownPicker', () => {
    const wrapper = factory({ disabled: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('disabled')).toBe(true)
  })

  it('transformTargetEnvironment maps items correctly', () => {
    const wrapper = factory()
    const items = [
      { id: 1, name: 'Production', archived: false },
      { id: 2, name: 'Staging', archived: true },
    ]
    const result = wrapper.vm.transformTargetEnvironment({ items })
    expect(result).toEqual([
      { text: 'Production', key: 1, id: 1, archived: false },
      { text: 'Staging', key: 2, id: 2, archived: true },
    ])
  })

  it('transformTargetEnvironment emits update:modelValue(0) for archived selected value', () => {
    const wrapper = factory({
      modelValue: 3,
      validateArchivedValue: true,
    })
    const items = [
      { id: 1, name: 'Production', key: 1, archived: false },
    ]
    wrapper.vm.transformTargetEnvironment({ items })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
  })

  it('searchTargetEnvironments calls API', async () => {
    const wrapper = factory()
    const result = await wrapper.vm.searchTargetEnvironments('Prod', [])
    expect(mockGetTargetEnvironmentsApi).toHaveBeenCalled()
  })

  it('searchTargetEnvironments fetches by ids when modelValue set and not dirty', async () => {
    const wrapper = factory({ modelValue: 1 })
    await wrapper.vm.searchTargetEnvironments('', [])
    expect(mockGetTargetEnvironmentsApi).toHaveBeenCalledWith(
      { ids: [1] },
      expect.any(Number),
      0,
      { archived: true }
    )
  })

  it('emits update:modelValue when FlotoDropdownPicker updates', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:model-value', 2)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
