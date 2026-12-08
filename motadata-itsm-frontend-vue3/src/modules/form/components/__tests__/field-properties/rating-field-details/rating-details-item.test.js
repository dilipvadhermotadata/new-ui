import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({ isRtl: false }),
}))

vi.mock('@data/attachment', () => ({
  buildGenericImageUrlFromRefFileName: vi.fn((refFileName) => `/uploads/${refFileName}`),
}))

vi.mock('@/components/emoji-picker.vue', () => ({
  default: { template: '<div />', name: 'EmojiPicker' },
}))

import { shallowMount } from '@vue/test-utils'
import RatingDetailsItem from '../../../field-properties/rating-field-details/rating-details-item.vue'

const defaultItem = { guid: 'rating-1', emoji: '⭐', description: 'Excellent' }
const updateFn = vi.fn()
const removeFn = vi.fn()

describe('RatingDetailsItem', () => {
  it('renders without errors with emoji type', () => {
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 1,
        update: updateFn,
        remove: removeFn,
        ratingType: 'emoji',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without errors with star type', () => {
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 2,
        update: updateFn,
        remove: removeFn,
        ratingType: 'star',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without errors with custom type', () => {
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: { ...defaultItem, emojiFileSrc: undefined },
        scaleNumber: 1,
        update: updateFn,
        remove: removeFn,
        ratingType: 'custom',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('isRtl computed returns false when authStore.isRtl is false', () => {
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 1,
        update: updateFn,
        remove: removeFn,
        ratingType: 'emoji',
      },
    })
    expect(wrapper.vm.$.setupState.isRtl).toBe(false)
  })

  it('handleChangeCustomEmoji calls update with file data when data is provided', () => {
    const update = vi.fn()
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 1,
        update,
        remove: removeFn,
        ratingType: 'custom',
      },
    })
    const fileData = [{ refFileName: 'image.png' }]
    wrapper.vm.$.setupState.handleChangeCustomEmoji(fileData)
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        emojiFileRefName: 'image.png',
        emojiFileSrc: '/uploads/image.png',
      })
    )
  })

  it('handleChangeCustomEmoji calls update with null when empty data', () => {
    const update = vi.fn()
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 1,
        update,
        remove: removeFn,
        ratingType: 'custom',
      },
    })
    wrapper.vm.$.setupState.handleChangeCustomEmoji([])
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        emojiFileRefName: null,
        emojiFileSrc: undefined,
      })
    )
  })

  it('disabled prop defaults to false', () => {
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 1,
        update: updateFn,
        remove: removeFn,
        ratingType: 'emoji',
      },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts scaleNumber prop', () => {
    const wrapper = shallowMount(RatingDetailsItem, {
      props: {
        item: defaultItem,
        scaleNumber: 5,
        update: updateFn,
        remove: removeFn,
        ratingType: 'star',
      },
    })
    expect(wrapper.props('scaleNumber')).toBe(5)
  })
})
