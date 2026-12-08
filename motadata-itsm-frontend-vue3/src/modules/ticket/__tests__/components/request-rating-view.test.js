import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@state/form/formStore', () => ({
  useFormStore: () => ({
    feedbackFields: vi.fn(() => [
      {
        canDelete: false,
        ratingType: 'star',
        ratingScales: [
          { scaleNumber: 1, emoji: '1', description: 'Bad' },
          { scaleNumber: 2, emoji: '2', description: 'Ok' },
          { scaleNumber: 3, emoji: '3', description: 'Good' },
        ],
      },
    ]),
  }),
}))

import RequestRatingView from '../../components/request-rating-view.vue'

describe('request-rating-view.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) =>
    shallowMount(RequestRatingView, { props: { modelValue: 3, ...props } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('currentValue returns modelValue', () => {
    expect(mount().vm.currentValue).toBe(3)
  })

  it('does not emit change when disabled', () => {
    const wrapper = mount({ disabled: true })
    wrapper.vm.handleChange(5)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('emits change and update:modelValue when not disabled', () => {
    const wrapper = mount({ disabled: false })
    wrapper.vm.handleChange(5)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([5])
    expect(wrapper.emitted('change')[0]).toEqual([5])
  })

  it('renders rating scale items from feedback fields', () => {
    const wrapper = mount()
    const items = wrapper.findAll('.sigle-emoji')
    expect(items).toHaveLength(3)
  })
})
