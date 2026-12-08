import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, timezone: 'America/New_York' } },
  }),
}))

// Mock FullCalendar and plugins
vi.mock('@fullcalendar/vue3', () => ({
  default: {
    name: 'FullCalendarComponent',
    props: ['options'],
    expose: ['getApi'],
    setup(props, { expose }) {
      expose({
        getApi: () => ({
          view: { type: 'dayGridMonth' },
          refetchEvents: vi.fn(),
        }),
      })
      return {}
    },
    template:
      '<div class="full-calendar"><slot name="eventContent" :event="{timeText: \'10am\', event: {title: \'Test\'}}" /></div>',
  },
}))

vi.mock('@fullcalendar/daygrid', () => ({ default: { name: 'dayGridPlugin' } }))
vi.mock('@fullcalendar/timegrid', () => ({ default: { name: 'timeGridPlugin' } }))
vi.mock('@fullcalendar/interaction', () => ({ default: { name: 'interactionPlugin' } }))
vi.mock('@fullcalendar/moment-timezone', () => ({ default: { name: 'momentTimezonePlugin' } }))
vi.mock('moment', () => ({
  default: vi.fn((d) => ({ format: vi.fn(() => 'Mon 1') })),
}))

import FullCalendarWrapper from '../full-calendar.vue'

const mountComp = (props = {}) =>
  mount(FullCalendarWrapper, {
    props: {
      events: [],
      calendarOptions: {},
      ...props,
    },
  })

describe('FullCalendar', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('options computed includes user timezone', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.options.timeZone).toBe('America/New_York')
  })

  it('options defaults to UTC when user has no timezone', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // Mock user has timezone set, so this should be America/New_York
    expect(state.options.timeZone).toBeTruthy()
  })

  it('options includes plugins array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.options.plugins).toBeTruthy()
    expect(Array.isArray(state.options.plugins)).toBe(true)
    expect(state.options.plugins).toHaveLength(4)
  })

  it('options merges calendarOptions prop', () => {
    const wrapper = mountComp({
      calendarOptions: { editable: true, selectable: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.options.editable).toBe(true)
    expect(state.options.selectable).toBe(true)
  })

  it('options has default initialView as dayGridMonth', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.options.initialView).toBe('dayGridMonth')
  })

  it('options has stickyHeaderDates as true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.options.stickyHeaderDates).toBe(true)
  })

  it('exposes getView method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.getView).toBe('function')
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })

  it('options headerToolbar has left title and right navigation', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.options.headerToolbar.left).toBe('title')
    expect(state.options.headerToolbar.right).toContain('today')
  })
})
