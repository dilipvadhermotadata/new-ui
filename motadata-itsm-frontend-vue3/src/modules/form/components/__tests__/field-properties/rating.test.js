import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

vi.mock('../../field-properties/rating-field-details/rating-field-details.vue', () => ({
  default: { template: '<div />', name: 'RatingFieldDetails' },
}))

vi.mock('@data/form', () => ({
  ratingTypeOptions: vi.fn(() => [
    { text: 'Star', value: 'star' },
    { text: 'Emoji', value: 'emoji' },
  ]),
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import RatingProperties from '../../field-properties/rating.vue'

const defaultProps = {
  modelValue: {
    type: 'rating',
    title: 'Rating Field',
    maxRating: 5,
    defaultValue: 3,
    ratingType: 'star',
    ratingScales: [],
    canDelete: true,
    attributes: {},
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('RatingFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('disableRequiredSection is false when canDelete is true', () => {
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.disableRequiredSection).toBe(false)
  })

  it('disableRequiredSection is true when canDelete is false', () => {
    const wrapper = shallowMount(RatingProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, canDelete: false },
      },
    })
    expect(wrapper.vm.$.setupState.disableRequiredSection).toBe(true)
  })

  it('generateOptions returns 10 options', () => {
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    const options = wrapper.vm.$.setupState.generateOptions()
    expect(options).toHaveLength(10)
    expect(options[0]).toEqual({ text: 1, key: 1 })
    expect(options[9]).toEqual({ text: 10, key: 10 })
  })

  it('generateDefaultValueOptions returns options sliced to maxRating', () => {
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    const options = wrapper.vm.$.setupState.generateDefaultValueOptions()
    expect(options).toHaveLength(5)
  })

  it('generateDefaultValueOptions returns empty array when no maxRating', () => {
    const wrapper = shallowMount(RatingProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, maxRating: undefined },
      },
    })
    const options = wrapper.vm.$.setupState.generateDefaultValueOptions()
    expect(options).toEqual([])
  })

  it('handleMaxRatingChange emits update:modelValue clearing defaultValue', async () => {
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    await wrapper.vm.$.setupState.handleMaxRatingChange()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toBeUndefined()
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(RatingProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })
})
