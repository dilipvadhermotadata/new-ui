import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import moment from 'moment'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import ChangeCalendar from '@/modules/ticket/components/detail/sidebar-v2/change-calendar.vue'

const stubs = {
  MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
  MIcon: { props: ['name'], template: '<i :data-icon="name" />' },
  MTooltip: {
    name: 'MTooltip',
    props: ['disabled', 'placement'],
    template:
      '<div class="tooltip-stub" :data-disabled="String(!!disabled)"><slot name="trigger" /><span class="tooltip-content"><slot /></span></div>',
  },
}

// Anchored to a fixed day so grid/selection assertions don't drift with the
// real clock.
const TODAY = moment().startOf('day')
const dayKey = (n) => TODAY.clone().date(n).format('YYYY-MM-DD')
const dayInMonth = (n) => TODAY.clone().date(n).valueOf()

const eventsOn = (day, n, over = {}) =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${i}`,
    start: day,
    group: 'Change Schedule',
    label: `Event ${i}`,
    color: 'red',
    ...over,
  }))

function mountCal(props = {}) {
  return mount(ChangeCalendar, { props, global: { stubs } })
}

const state = (w) => w.vm.$.setupState

describe('ChangeCalendar — grid', () => {
  let wrapper

  beforeEach(() => {
    wrapper = null
  })

  it('renders six fixed weeks so the card height never jumps', () => {
    wrapper = mountCal()
    expect(state(wrapper).monthDays).toHaveLength(42)
    expect(wrapper.findAll('.cal-day')).toHaveLength(42)
  })

  it('starts weeks on Monday', () => {
    wrapper = mountCal()
    expect(moment(state(wrapper).monthDays[0].key, 'YYYY-MM-DD').isoWeekday()).toBe(1)
  })

  it('marks today and flags days outside the visible month', () => {
    wrapper = mountCal()
    const days = state(wrapper).monthDays
    expect(days.filter((d) => d.isToday)).toHaveLength(1)
    expect(days.some((d) => !d.inMonth)).toBe(true)
  })

  it('groups events onto their day', () => {
    wrapper = mountCal({
      events: [
        { id: 'a', start: dayInMonth(10), group: 'Change Schedule', label: 'Scheduled start' },
        { id: 'b', start: dayInMonth(10), group: 'Planned Rollout', label: 'Rollout start' },
        { id: 'c', start: dayInMonth(12), group: 'Planned Rollout', label: 'Rollout end' },
      ],
    })
    const byDay = state(wrapper).eventsByDay
    expect(byDay[dayKey(10)]).toHaveLength(2)
    expect(byDay[dayKey(12)]).toHaveLength(1)
  })

  it('dots a day with the first event colour and titles the count', async () => {
    wrapper = mountCal({ events: eventsOn(dayInMonth(10), 2, { color: 'green' }) })
    await wrapper.vm.$nextTick()
    const tip = wrapper
      .findAll('.tooltip-stub')
      .find(
        (t) =>
          t.find('.cal-day-dot').exists() &&
          t.find('.cal-day-dot').attributes('style').includes('green')
      )
    const cell = tip.find('.cal-day')
    expect(tip.find('.tooltip-content').text()).toBe('2 schedule entries')
    expect(tip.attributes('data-disabled')).toBe('false')
    expect(cell.attributes('title')).toBeUndefined()
    expect(cell.find('.cal-day-dot').attributes('style')).toContain('green')
  })

  it('leaves days without events undotted', () => {
    wrapper = mountCal()
    const dots = wrapper.findAll('.cal-day-dot')
    expect(dots).toHaveLength(42)
    expect(dots.every((d) => d.attributes('style').includes('transparent'))).toBe(true)
  })
})

describe('ChangeCalendar — navigation', () => {
  it('offers month navigation only — the reference card has no year jump', () => {
    const navTips = mountCal()
      .findAll('.tooltip-stub')
      .filter((t) => t.find('.cal-nav').exists())
    expect(navTips.map((t) => t.find('.tooltip-content').text())).toEqual([
      'previous_month',
      'next_month',
    ])
    expect(navTips.every((t) => t.find('.cal-nav').attributes('title') === undefined)).toBe(true)
  })

  it('steps a month at a time in both directions', async () => {
    const wrapper = mountCal()
    const start = state(wrapper).viewMonth.clone()

    await wrapper.findAll('.cal-nav')[1].trigger('click')
    expect(state(wrapper).viewMonth.diff(start, 'months')).toBe(1)

    await wrapper.findAll('.cal-nav')[0].trigger('click')
    expect(state(wrapper).viewMonth.diff(start, 'months')).toBe(0)
  })

  it('never lands on a non-existent day when stepping across month lengths', async () => {
    const wrapper = mountCal()
    // Jan 31 + 1 month would be Feb 31; tracking the first of the month avoids it.
    state(wrapper).viewMonth = moment('2026-01-31').startOf('month')
    await wrapper.vm.$nextTick()
    state(wrapper).shift(1)
    await wrapper.vm.$nextTick()
    expect(state(wrapper).viewMonth.format('YYYY-MM-DD')).toBe('2026-02-01')
  })

  it('follows a selection made outside the visible month', async () => {
    const wrapper = mountCal()
    const nextMonth = TODAY.clone().add(1, 'month').startOf('month')
    state(wrapper).selectedKey = nextMonth.format('YYYY-MM-DD')
    await wrapper.vm.$nextTick()
    expect(state(wrapper).viewMonth.isSame(nextMonth, 'month')).toBe(true)
  })
})

describe('ChangeCalendar — selected day', () => {
  const select = async (wrapper, n) => {
    state(wrapper).selectedKey = dayKey(n)
    await wrapper.vm.$nextTick()
  }

  it("clicking a day cell selects it and lists that day's events", async () => {
    const wrapper = mountCal({
      events: eventsOn(dayInMonth(15), 1, { label: 'Go-live', group: 'Rollout' }),
    })
    const cell = state(wrapper).monthDays.findIndex((d) => d.key === dayKey(15))
    await wrapper.findAll('.cal-day')[cell].trigger('click')
    expect(state(wrapper).selectedKey).toBe(dayKey(15))
    expect(wrapper.find('.cal-event-group').text()).toBe('Rollout')
    expect(wrapper.findAll('.cal-day-num')[cell].classes()).toContain('is-selected')
  })

  it('shows the empty text when the selected day has no events', () => {
    expect(mountCal({ events: [] }).find('.cal-empty').text()).toBe('No changes scheduled')
  })

  it('leads each row with the group, tinted with that event colour', async () => {
    const wrapper = mountCal({
      events: eventsOn(dayInMonth(15), 1, {
        group: 'Planned Rollout',
        label: 'Rollout start',
        color: 'green',
      }),
    })
    await select(wrapper, 15)
    const group = wrapper.find('.cal-event-group')
    expect(group.text()).toBe('Planned Rollout')
    expect(group.attributes('style')).toContain('green')
    expect(wrapper.find('.cal-event-when').text()).toMatch(/^Rollout start · /)
  })

  it('falls back to an italic placeholder when an event has no description', async () => {
    const wrapper = mountCal({ events: eventsOn(dayInMonth(15), 1) })
    await select(wrapper, 15)
    const desc = wrapper.find('.cal-event-desc')
    expect(desc.text()).toBe('No description added')
    expect(desc.classes()).toContain('is-empty')
  })

  it('shows a real description without the placeholder styling', async () => {
    const wrapper = mountCal({
      events: eventsOn(dayInMonth(15), 1, { description: 'Two sites offline' }),
    })
    await select(wrapper, 15)
    const desc = wrapper.find('.cal-event-desc')
    expect(desc.text()).toBe('Two sites offline')
    expect(desc.classes()).not.toContain('is-empty')
  })

  it('collapses past the first two events', async () => {
    const wrapper = mountCal({ events: eventsOn(dayInMonth(15), 3) })
    await select(wrapper, 15)
    expect(wrapper.findAll('.cal-event')).toHaveLength(2)
    await wrapper.find('.cal-more').trigger('click')
    expect(wrapper.findAll('.cal-event')).toHaveLength(3)
  })

  it('pluralises the collapse toggle and switches to Show less', async () => {
    let wrapper = mountCal({ events: eventsOn(dayInMonth(15), 3) })
    await select(wrapper, 15)
    expect(state(wrapper).moreToggleLabel).toBe('View 1 more schedule')

    state(wrapper).showAllEvents = true
    await wrapper.vm.$nextTick()
    expect(state(wrapper).moreToggleLabel).toBe('Show less')

    wrapper = mountCal({ events: eventsOn(dayInMonth(15), 4) })
    await select(wrapper, 15)
    expect(state(wrapper).moreToggleLabel).toBe('View 2 more schedules')
  })

  it('hides the toggle at two events or fewer', async () => {
    const wrapper = mountCal({ events: eventsOn(dayInMonth(15), 2) })
    await select(wrapper, 15)
    expect(wrapper.find('.cal-more').exists()).toBe(false)
  })

  it('resets the expanded list when another day is picked', async () => {
    const wrapper = mountCal({ events: eventsOn(dayInMonth(15), 3) })
    await select(wrapper, 15)
    state(wrapper).showAllEvents = true
    await select(wrapper, 20)
    expect(state(wrapper).showAllEvents).toBe(false)
  })
})
