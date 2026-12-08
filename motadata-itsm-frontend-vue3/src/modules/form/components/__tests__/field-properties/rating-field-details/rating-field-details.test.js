import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../field-properties/rating-field-details/rating-details-item.vue', () => ({
  default: { template: '<div />', name: 'RatingDetailsItem' },
}))

import { shallowMount } from '@vue/test-utils'
import RatingFieldDetails from '../../../field-properties/rating-field-details/rating-field-details.vue'

const MultipleFormItemsStub = {
  template: '<div />',
  name: 'MultipleFormItems',
  props: [
    'modelValue',
    'defaultData',
    'maxItems',
    'buttonSize',
    'showIcon',
    'canAdd',
    'addBtnText',
  ],
}

const mountOpts = {
  global: {
    stubs: {
      MultipleFormItems: MultipleFormItemsStub,
      FlotoAnchorLink: { template: '<a><slot /></a>' },
      MIcon: true,
    },
  },
}

describe('RatingFieldDetails', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('ratingDetails computed getter returns modelValue', () => {
    const items = [{ guid: 'r1', emoji: '⭐', description: 'Excellent' }]
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { modelValue: items, maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.ratingDetails).toEqual(items)
  })

  it('ratingDetails computed getter returns empty array when modelValue is null', () => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { modelValue: null, maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.ratingDetails).toEqual([])
  })

  it('ratingDetails computed setter emits update:modelValue', () => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { modelValue: [], maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    const newItems = [{ guid: 'r2', emoji: '⭐', description: 'Good' }]
    wrapper.vm.$.setupState.ratingDetails = newItems
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newItems])
  })

  it('ratingDetails setter emits empty array when set to null', () => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { modelValue: [], maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    wrapper.vm.$.setupState.ratingDetails = null
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([[]])
  })

  it('canAdd prop defaults to true', () => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    expect(wrapper.props('canAdd')).toBe(true)
  })

  it('disabled defaults to false', () => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('watch on maxItems trims ratingDetails', async () => {
    const items = [
      { guid: 'r1', emoji: '⭐', description: 'A' },
      { guid: 'r2', emoji: '⭐', description: 'B' },
      { guid: 'r3', emoji: '⭐', description: 'C' },
    ]
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { modelValue: items, maxItems: 3, ratingType: 'emoji' },
      ...mountOpts,
    })
    await wrapper.setProps({ maxItems: 2 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].length).toBe(2)
  })

  it('watch on ratingType resets ratingDetails', async () => {
    const items = [{ guid: 'r1', emoji: '⭐', description: 'A' }]
    const wrapper = shallowMount(RatingFieldDetails, {
      props: { modelValue: items, maxItems: 5, ratingType: 'emoji' },
      ...mountOpts,
    })
    await wrapper.setProps({ ratingType: 'star' })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toEqual([])
  })

  const mountWithVModel = (props) => {
    const wrapper = shallowMount(RatingFieldDetails, {
      props: {
        ...props,
        'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
      },
      ...mountOpts,
    })
    return wrapper
  }

  it('restores previously entered scales when switching the rating type back', async () => {
    const starScales = [
      { guid: 'r1', emoji: '⭐', description: 'Poor' },
      { guid: 'r2', emoji: '⭐', description: 'Great' },
    ]
    const wrapper = mountWithVModel({ modelValue: starScales, maxItems: 2, ratingType: 'star' })

    await wrapper.setProps({ ratingType: 'custom' })
    expect(wrapper.props('modelValue')).toEqual([])

    await wrapper.setProps({ ratingType: 'star' })
    expect(wrapper.props('modelValue')).toEqual(starScales)
  })

  it('keeps scales entered for each type independently', async () => {
    const starScales = [{ guid: 'r1', emoji: '⭐', description: 'Star row' }]
    const customScales = [{ guid: 'c1', emojiFileSrc: 'a.png', description: 'Custom row' }]
    const wrapper = mountWithVModel({ modelValue: starScales, maxItems: 5, ratingType: 'star' })

    await wrapper.setProps({ ratingType: 'custom' })
    await wrapper.setProps({ modelValue: customScales })
    await wrapper.setProps({ ratingType: 'star' })
    expect(wrapper.props('modelValue')).toEqual(starScales)

    await wrapper.setProps({ ratingType: 'custom' })
    expect(wrapper.props('modelValue')).toEqual(customScales)
  })

  it('trims restored scales to the current maxItems', async () => {
    const starScales = [
      { guid: 'r1', emoji: '⭐', description: 'A' },
      { guid: 'r2', emoji: '⭐', description: 'B' },
      { guid: 'r3', emoji: '⭐', description: 'C' },
    ]
    const wrapper = mountWithVModel({ modelValue: starScales, maxItems: 3, ratingType: 'star' })

    await wrapper.setProps({ ratingType: 'emoji' })
    await wrapper.setProps({ maxItems: 2 })
    await wrapper.setProps({ ratingType: 'star' })
    expect(wrapper.props('modelValue')).toEqual(starScales.slice(0, 2))
  })
})
