import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div />' },
}))

const getScheduleApi = vi.fn(() => Promise.resolve({ frequency: 'daily', enableSchedule: true }))
const createScheduleApi = vi.fn(() => Promise.resolve({ frequency: 'daily' }))
vi.mock('../../../api/manage-baseline-api', () => ({
  getScheduleApi: (...a) => getScheduleApi(...a),
  createScheduleApi: (...a) => createScheduleApi(...a),
}))

import VarianceDetectionDrawer from '../variance-detection-drawer.vue'

describe('VarianceDetectionDrawer', () => {
  const hide = vi.fn()
  const submit = vi.fn()
  const stubs = {
    FlotoDrawerForm: {
      name: 'FlotoDrawerForm',
      props: ['open'],
      emits: ['cancel', 'submit'],
      setup(_, { slots }) {
        return () =>
          h('div', [slots.header?.(), slots.default?.(), slots.actions?.({ hide, submit })])
      },
    },
    MButton: {
      name: 'MButton',
      emits: ['click'],
      setup(_, { slots, attrs, emit }) {
        return () => h('button', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
      },
    },
    MIcon: {
      name: 'MIcon',
      props: ['name'],
      emits: ['click'],
      setup(props, { emit }) {
        return () => h('i', { 'data-icon': props.name, onClick: () => emit('click') })
      },
    },
    MTooltip: {
      name: 'MTooltip',
      setup(_, { slots }) {
        return () => h('div', [slots.trigger?.(), slots.default?.()])
      },
    },
  }
  const mountIt = () => mount(VarianceDetectionDrawer, { global: { stubs } })
  const drawer = (w) => w.findComponent({ name: 'FlotoDrawerForm' })
  const openDrawer = async (w) => {
    vi.useFakeTimers()
    await w.find('a').trigger('click')
    vi.advanceTimersByTime(400)
    vi.useRealTimers()
    await flushPromises()
  }
  const mountOpen = async (schedule) => {
    if (schedule !== undefined) {
      getScheduleApi.mockResolvedValueOnce(schedule)
    }
    const w = mountIt()
    await openDrawer(w)
    return w
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('mounts', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('offers four schedule frequencies when editing', async () => {
    const w = await mountOpen()
    await w.find('[data-icon="pencil"]').trigger('click')
    const picker = w.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.vm.$attrs.options.map((o) => o.key)).toEqual([
      'once',
      'daily',
      'weekly',
      'monthly',
    ])
  })

  it('loads the schedule from the api when the drawer opens', async () => {
    const w = await mountOpen()
    expect(getScheduleApi).toHaveBeenCalledTimes(1)
    expect(w.text()).toContain('daily')
    expect(w.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
  })

  it('triggering the drawer emits trigger and opens it after a delay', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    expect(w.emitted('trigger')).toBeTruthy()
    expect(drawer(w).props('open')).toBe(false)
    vi.runAllTimers()
    await w.vm.$nextTick()
    expect(drawer(w).props('open')).toBe(true)
  })

  it('cancelling the drawer closes it, leaves edit mode and clears the schedule', async () => {
    const w = await mountOpen()
    await w.find('[data-icon="pencil"]').trigger('click')
    expect(w.find('#save-btn').exists()).toBe(true)
    drawer(w).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(drawer(w).props('open')).toBe(false)
    expect(w.find('#save-btn').exists()).toBe(false)
    expect(w.text()).toContain('---')
  })

  it('submitting creates the schedule, refreshes and closes the drawer', async () => {
    const w = await mountOpen()
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(createScheduleApi).toHaveBeenCalledWith({ frequency: 'daily', enableSchedule: true })
    expect(w.emitted('refresh')).toBeTruthy()
    expect(drawer(w).props('open')).toBe(false)
  })

  it('submitting sends the current schedule value', async () => {
    const w = await mountOpen()
    await w.find('[data-icon="pencil"]').trigger('click')
    w.findComponent({ name: 'DailyInput' }).vm.$emit('update:modelValue', { frequency: 'weekly' })
    await w.vm.$nextTick()
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(createScheduleApi).toHaveBeenCalledWith({ frequency: 'weekly' })
  })

  it('shows the empty state with a create button when nothing is scheduled', async () => {
    const w = await mountOpen(null)
    expect(w.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
    expect(w.find('#save-btn').exists()).toBe(false)
    expect(w.findAll('button').some((b) => b.text() === 'create_schedule')).toBe(true)
  })

  it('loads the schedule into the form when the drawer is triggered', async () => {
    const w = await mountOpen({ frequency: 'weekly', enableSchedule: false })
    expect(drawer(w).props('open')).toBe(true)
    expect(w.findComponent({ name: 'WeeklyInput' }).exists()).toBe(true)
    expect(w.text()).toContain('weekly')
    expect(w.text()).toContain('no')
    expect(w.find('#save-btn').exists()).toBe(false)
  })

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['monthly', 'MonthlyInput'],
  ])('renders %s input', async (frequency, name) => {
    const w = await mountOpen({ frequency, enableSchedule: true })
    expect(w.findComponent({ name }).exists()).toBe(true)
    expect(w.text()).toContain('yes')
  })

  it('edit pencil enables editing and times icon reverts changes', async () => {
    const w = await mountOpen({ frequency: 'daily' })
    await w.find('[data-icon="pencil"]').trigger('click')
    expect(w.find('#save-btn').exists()).toBe(true)
    w.findComponent({ name: 'DailyInput' }).vm.$emit('update:modelValue', { frequency: 'weekly' })
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'WeeklyInput' }).exists()).toBe(true)
    await w.find('[data-icon="times"]').trigger('click')
    expect(w.find('#save-btn').exists()).toBe(false)
    expect(w.findComponent({ name: 'WeeklyInput' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
  })

  it('shows --- for an empty frequency while viewing', async () => {
    const w = await mountOpen({ id: 1 })
    expect(w.text()).toContain('---')
  })

  it('save and cancel buttons call the slot actions', async () => {
    const w = await mountOpen()
    await w.find('[data-icon="pencil"]').trigger('click')
    await w.find('#save-btn').trigger('click')
    expect(submit).toHaveBeenCalled()
    await w.find('#cancel-btn').trigger('click')
    expect(hide).toHaveBeenCalled()
  })
})
