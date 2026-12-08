import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

import RadioCard from '../radio-card.vue'

const OPTIONS = [
  { key: 'a', text: 'Alpha', icon: 'star' },
  { key: 'b', text: 'Beta', description: 'second choice', image: '/beta.png' },
  { key: 'c', text: 'Gamma' },
]

const factory = (props = {}) => mount(RadioCard, { props: { options: OPTIONS, ...props } })
const cards = (w) => w.findAll('[role="button"]')

describe('RadioCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named RadioCard', () => {
      expect(RadioCard.name).toBe('RadioCard')
    })

    it('renders one card per option', () => {
      expect(cards(factory())).toHaveLength(3)
    })

    it('renders nothing when there are no options', () => {
      expect(cards(factory({ options: [] }))).toHaveLength(0)
    })

    it('defaults to an empty option list', () => {
      expect(cards(mount(RadioCard))).toHaveLength(0)
    })

    it('shows each option text', () => {
      const text = factory().text()
      expect(text).toContain('Alpha')
      expect(text).toContain('Beta')
      expect(text).toContain('Gamma')
    })

    it('shows a description only when the option has one', () => {
      expect(factory().text()).toContain('second choice')
      expect(cards(factory())[0].text()).not.toContain('second choice')
    })

    it('renders an image when the option supplies one', () => {
      const img = cards(factory())[1].find('img')
      expect(img.exists()).toBe(true)
      expect(img.attributes('src')).toBe('/beta.png')
    })

    it('renders an icon instead when there is no image', () => {
      expect(cards(factory())[0].find('img').exists()).toBe(false)
    })

    it('renders neither when the option has no image and no icon', () => {
      expect(cards(factory())[2].find('img').exists()).toBe(false)
    })

    it('renders a count badge only for options that supply a count, including 0', () => {
      const wrapper = factory({
        options: [
          { key: 'a', text: 'Alpha', count: 0 },
          { key: 'b', text: 'Beta', count: 3 },
          { key: 'c', text: 'Gamma' },
        ],
      })
      const badge = (card) => card.find('.rounded-full')
      expect(badge(cards(wrapper)[0]).text()).toBe('0')
      expect(badge(cards(wrapper)[1]).text()).toBe('3')
      expect(badge(cards(wrapper)[2]).exists()).toBe(false)
    })
  })

  describe('selection indicator', () => {
    const indicators = (card) =>
      card
        .findAllComponents({ name: 'MIcon' })
        .filter((icon) => ['circle', 'check-circle'].includes(icon.attributes('name')))

    it('shows the check-circle indicator by default', () => {
      expect(indicators(cards(factory({ modelValue: 'a' }))[0])).toHaveLength(1)
    })

    it.each([false, true])('hideIndicator drops it (indicatorStart=%s)', (indicatorStart) => {
      const wrapper = factory({ modelValue: 'a', hideIndicator: true, indicatorStart })
      cards(wrapper).forEach((card) => expect(indicators(card)).toHaveLength(0))
    })
  })

  describe('selection state', () => {
    it('highlights only the selected card', () => {
      const list = cards(factory({ modelValue: 'b' }))
      expect(list[0].classes()).toContain('border-neutral-lighter')
      expect(list[1].classes()).toContain('border-primary')
      expect(list[2].classes()).toContain('border-neutral-lighter')
    })

    it('highlights nothing when no value is set', () => {
      cards(factory()).forEach((c) => expect(c.classes()).toContain('border-neutral-lighter'))
    })

    it('moves the highlight when the value changes', async () => {
      const wrapper = factory({ modelValue: 'a' })
      expect(cards(wrapper)[0].classes()).toContain('border-primary')
      await wrapper.setProps({ modelValue: 'c' })
      expect(cards(wrapper)[0].classes()).toContain('border-neutral-lighter')
      expect(cards(wrapper)[2].classes()).toContain('border-primary')
    })

    it('matches a numeric key', () => {
      const wrapper = mount(RadioCard, {
        props: { options: [{ key: 1, text: 'One' }], modelValue: 1 },
      })
      expect(cards(wrapper)[0].classes()).toContain('border-primary')
    })

    it('does not match a numeric value against a string key', () => {
      const wrapper = mount(RadioCard, {
        props: { options: [{ key: '1', text: 'One' }], modelValue: 1 },
      })
      expect(cards(wrapper)[0].classes()).toContain('border-neutral-lighter')
    })
  })

  describe('disabled state', () => {
    it('marks every card unselectable when the whole control is disabled', () => {
      cards(factory({ disabled: true })).forEach((c) => {
        expect(c.classes()).toContain('cursor-not-allowed')
        expect(c.attributes('tabindex')).toBe('-1')
      })
    })

    it('marks only the disabled option when one option is disabled', () => {
      const wrapper = mount(RadioCard, {
        props: {
          options: [
            { key: 'a', text: 'Alpha' },
            { key: 'b', text: 'Beta', disabled: true },
          ],
        },
      })
      expect(cards(wrapper)[0].classes()).toContain('cursor-pointer')
      expect(cards(wrapper)[1].classes()).toContain('cursor-not-allowed')
    })

    it('keeps enabled cards focusable', () => {
      expect(cards(factory())[0].attributes('tabindex')).toBe('0')
    })
  })

  describe('v-model binding', () => {
    it('emits update:modelValue with the option key on click', async () => {
      const wrapper = factory()
      await cards(wrapper)[1].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['b'])
    })

    it('emits update:modelValue on enter', async () => {
      const wrapper = factory()
      await cards(wrapper)[2].trigger('keydown.enter')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['c'])
    })

    it('re-emits when the already selected card is clicked again', async () => {
      const wrapper = factory({ modelValue: 'a' })
      await cards(wrapper)[0].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['a'])
    })

    it('stays silent when the whole control is disabled', async () => {
      const wrapper = factory({ disabled: true })
      await cards(wrapper)[0].trigger('click')
      await cards(wrapper)[0].trigger('keydown.enter')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('stays silent for a disabled option but still works for its neighbour', async () => {
      const wrapper = mount(RadioCard, {
        props: {
          options: [
            { key: 'a', text: 'Alpha' },
            { key: 'b', text: 'Beta', disabled: true },
          ],
        },
      })
      await cards(wrapper)[1].trigger('click')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      await cards(wrapper)[0].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['a'])
    })

    it('emits once per click, not once per card', async () => {
      const wrapper = factory()
      await cards(wrapper)[0].trigger('click')
      expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    })
  })
})
