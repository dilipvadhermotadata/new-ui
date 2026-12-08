import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import RatingPicker from '@components/rating-picker.vue'

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
}

const starScales = [
  { scaleNumber: 1, emoji: '⭐', description: 'Poor' },
  { scaleNumber: 2, emoji: '⭐', description: 'Fair' },
  { scaleNumber: 3, emoji: '⭐', description: 'Good' },
  { scaleNumber: 4, emoji: '⭐', description: 'Great' },
  { scaleNumber: 5, emoji: '⭐', description: 'Excellent' },
]

const emojiScales = [
  { scaleNumber: 1, emoji: '😡', description: 'Angry' },
  { scaleNumber: 2, emoji: '😐', description: 'Neutral' },
  { scaleNumber: 3, emoji: '😊', description: 'Happy' },
]

describe('RatingPicker', () => {
  const wrap = (props = {}) =>
    mount(RatingPicker, { props: { ratingScales: starScales, ratingType: 'star', ...props }, global: { stubs } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders correct number of emoji elements', () => {
    expect(wrap().findAll('.sigle-emoji')).toHaveLength(5)
  })

  it('renders emoji text for non-custom type', () => {
    const w = wrap({ ratingScales: emojiScales, ratingType: 'emoji' })
    expect(w.text()).toContain('😡')
    expect(w.text()).toContain('😐')
    expect(w.text()).toContain('😊')
  })

  it('applies active for star type (up to selected)', () => {
    const items = wrap({ modelValue: 3 }).findAll('.sigle-emoji')
    expect(items[0].classes()).toContain('active')
    expect(items[1].classes()).toContain('active')
    expect(items[2].classes()).toContain('active')
    expect(items[3].classes()).not.toContain('active')
  })

  it('applies active for non-star type (exact match only)', () => {
    const items = wrap({ modelValue: 2, ratingScales: emojiScales, ratingType: 'emoji' }).findAll('.sigle-emoji')
    expect(items[0].classes()).not.toContain('active')
    expect(items[1].classes()).toContain('active')
    expect(items[2].classes()).not.toContain('active')
  })

  it('shows active emoji description', () => {
    expect(wrap({ modelValue: 2, ratingScales: emojiScales, ratingType: 'emoji' }).text()).toContain('Neutral')
  })

  it('no description tag when no value', () => {
    expect(wrap({ ratingScales: emojiScales, ratingType: 'emoji' }).findComponent({ name: 'MTag' }).exists()).toBe(false)
  })

  it('emits update:modelValue on click', async () => {
    const w = wrap({ ratingScales: emojiScales, ratingType: 'emoji' })
    await w.findAll('.sigle-emoji')[1].trigger('click')
    expect(w.emitted('update:modelValue')?.[0]).toEqual([2])
  })

  it('does not emit when disabled', async () => {
    const w = wrap({ disabled: true, ratingScales: emojiScales, ratingType: 'emoji' })
    await w.findAll('.sigle-emoji')[0].trigger('click')
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('renders img for custom type', () => {
    const customScales = [
      { scaleNumber: 1, emojiFileSrc: '/img/e1.png', description: 'Bad' },
      { scaleNumber: 2, emojiFileSrc: '/img/e2.png', description: 'OK' },
    ]
    const imgs = wrap({ ratingScales: customScales, ratingType: 'custom' }).findAll('img')
    expect(imgs).toHaveLength(2)
    expect(imgs[0].attributes('src')).toBe('/img/e1.png')
  })
})
