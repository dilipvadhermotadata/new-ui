import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import Moment from 'moment'

import WfWeekdayChips from '../WfWeekdayChips.vue'

const factory = (props = {}) => mount(WfWeekdayChips, { props })
const chips = (w) => w.findAll('.wf-weekday-chip')

describe('WfWeekdayChips', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named WfWeekdayChips', () => {
      expect(WfWeekdayChips.name).toBe('WfWeekdayChips')
    })

    it('renders seven chips', () => {
      expect(chips(factory())).toHaveLength(7)
    })

    it('groups the chips for assistive technology', () => {
      const group = factory().find('.wf-weekday-chips')
      expect(group.attributes('role')).toBe('group')
      expect(group.attributes('aria-label')).toBe('days')
    })

    it('labels each chip with a localized short day name', () => {
      const labels = chips(factory()).map((c) => c.text())
      expect(labels).toHaveLength(7)
      labels.forEach((l) => expect(l.length).toBeGreaterThan(0))
      expect(new Set(labels).size).toBe(7)
    })

    it('orders the chips Sunday first, then Monday through Saturday', () => {
      const expected = [0, 1, 2, 3, 4, 5, 6].map((d) => Moment().day(d).format('ddd'))
      expect(chips(factory()).map((c) => c.text())).toEqual(expected)
    })
  })

  describe('selection state', () => {
    it('marks nothing selected by default', () => {
      chips(factory()).forEach((c) => {
        expect(c.classes()).not.toContain('wf-weekday-chip--active')
        expect(c.attributes('aria-pressed')).toBe('false')
      })
    })

    it('marks the selected day active', () => {
      // key 1 is Monday, which sits second in the Sunday-first row
      const list = chips(factory({ modelValue: [1] }))
      expect(list[1].classes()).toContain('wf-weekday-chip--active')
      expect(list[1].attributes('aria-pressed')).toBe('true')
      expect(list[0].classes()).not.toContain('wf-weekday-chip--active')
    })

    it('places Sunday, key 7, first in the row', () => {
      expect(chips(factory({ modelValue: [7] }))[0].classes()).toContain('wf-weekday-chip--active')
    })

    it('places Saturday, key 6, last in the row', () => {
      expect(chips(factory({ modelValue: [6] }))[6].classes()).toContain('wf-weekday-chip--active')
    })

    it('marks several days active at once', () => {
      const list = chips(factory({ modelValue: [7, 3, 6] }))
      const active = list
        .map((c, i) => (c.classes().includes('wf-weekday-chip--active') ? i : null))
        .filter((i) => i !== null)
      expect(active).toEqual([0, 3, 6])
    })

    it('accepts a bare number for a legacy single-day schedule', () => {
      expect(chips(factory({ modelValue: 2 }))[2].classes()).toContain('wf-weekday-chip--active')
    })

    it('treats null as nothing selected', () => {
      chips(factory({ modelValue: null })).forEach((c) =>
        expect(c.classes()).not.toContain('wf-weekday-chip--active')
      )
    })

    it('updates the highlight when the value changes', async () => {
      const wrapper = factory({ modelValue: [1] })
      expect(chips(wrapper)[1].classes()).toContain('wf-weekday-chip--active')
      await wrapper.setProps({ modelValue: [5] })
      expect(chips(wrapper)[1].classes()).not.toContain('wf-weekday-chip--active')
      expect(chips(wrapper)[5].classes()).toContain('wf-weekday-chip--active')
    })
  })

  describe('toggling', () => {
    it('adds a day that was not selected', async () => {
      const wrapper = factory({ modelValue: [] })
      await chips(wrapper)[1].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[1]])
    })

    it('appends to the existing selection, preserving order', async () => {
      const wrapper = factory({ modelValue: [7, 2] })
      await chips(wrapper)[4].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[7, 2, 4]])
    })

    it('removes a day that was already selected', async () => {
      const wrapper = factory({ modelValue: [7, 2, 4] })
      await chips(wrapper)[2].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[7, 4]])
    })

    it('can clear the last selected day', async () => {
      const wrapper = factory({ modelValue: [3] })
      await chips(wrapper)[3].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[]])
    })

    it('promotes a legacy number to an array on the first toggle', async () => {
      const wrapper = factory({ modelValue: 2 })
      await chips(wrapper)[1].trigger('click')
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[2, 1]])
    })

    it('does not mutate the array it was given', async () => {
      const modelValue = [1, 2]
      const wrapper = factory({ modelValue })
      await chips(wrapper)[3].trigger('click')
      expect(modelValue).toEqual([1, 2])
    })

    it('emits once per click', async () => {
      const wrapper = factory({ modelValue: [] })
      await chips(wrapper)[0].trigger('click')
      expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    })
  })

  describe('disabled state', () => {
    it('marks every chip disabled', () => {
      chips(factory({ disabled: true })).forEach((c) =>
        expect(c.attributes()).toHaveProperty('disabled')
      )
    })

    it('emits nothing on click when disabled', async () => {
      const wrapper = factory({ modelValue: [1], disabled: true })
      await chips(wrapper)[0].trigger('click')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('still shows the current selection when disabled', () => {
      expect(chips(factory({ modelValue: [1], disabled: true }))[1].classes()).toContain(
        'wf-weekday-chip--active'
      )
    })
  })
})
