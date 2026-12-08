import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, h } from 'vue'

// base-due-date-picker.test.js and -countdown.test.js drive the script. The
// three view modes (age, compact, full), the wording component inside them and
// the inline date picker are unreached.

const statusState = vi.hoisted(() => ({ store: null }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a?.prefix ? `${k}:${a.prefix}` : k), tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn() } }))
vi.mock('@/filters/duration', () => ({ default: (v) => `dur(${v})` }))
vi.mock('@/state/status', async () => {
  const { ref } = await import('vue')
  statusState.store = { requestStatus: ref([{ key: 5, text: 'Pending Approval' }]) }
  return { useStatusComputed: () => statusState.store }
})

import DueDatePicker from '../_base-due-date-picker.vue'

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    setup(_, { slots }) {
      return () => h('div', { class: 'tip' }, [slots.trigger?.(), slots.default?.()])
    },
  },
  MIcon: {
    name: 'MIcon',
    inheritAttrs: false,
    props: { name: String, size: String },
    setup(props, { attrs }) {
      return () => h('i', { ...attrs, class: [`icon-${props.name}`, attrs.class] })
    },
  },
  FlotoDatePicker: {
    name: 'FlotoDatePicker',
    props: { modelValue: null, showTime: Boolean, endOfDay: Boolean },
    emits: ['change', 'blur'],
    template: '<div class="date-picker" />',
  },
}

const st = (w) => w.vm.$.setupState
const NOW = 1700000000000

const factory = (props = {}, slots = {}) =>
  mount(DueDatePicker, {
    props: { modelValue: NOW + 60000, moduleName: 'request', ...props },
    slots,
    global: { stubs },
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

describe('FlotoDueDatePicker — how the remaining time is worded', () => {
  it('counts down to a due date still ahead', () => {
    expect(factory().text()).toContain('prefix_due_in')
  })

  it('counts up from a due date that has passed', () => {
    expect(factory({ modelValue: NOW - 60000 }).text()).toContain('prefix_overdue_by')
  })

  // A stopped counter is not late — it is waiting on someone.
  it('names the status a stopped counter is waiting in', () => {
    const text = factory({ modelValue: -NOW, statusId: 5 }).text()
    expect(text).toContain('Pending Approval')
    expect(text).toContain('since')
    expect(text).not.toContain('prefix_overdue_by')
  })

  it('states the age plainly when asked for an age', () => {
    const text = factory({ isShowAge: true, prefix: 'created' }).text()
    expect(text).toContain('created')
    expect(text).not.toContain('prefix_due_in')
  })

  it('names what the countdown is for', () => {
    expect(factory({ prefix: 'response' }).text()).toContain('prefix_due_in:response')
  })

  it('shows the formatted span of time', () => {
    expect(factory().text()).toMatch(/dur\(\d+\)/)
  })
})

describe('FlotoDueDatePicker — the age view', () => {
  it('shows only the age, with no clock to click', () => {
    const w = factory({ isShowAge: true, prefix: 'created' })
    expect(w.find('.icon-clock').exists()).toBe(false)
    expect(w.find('.icon-hourglass').exists()).toBe(false)
    expect(w.text()).toContain('created')
  })

  it('gives the caller a place to add to the tooltip', () => {
    const w = factory({ isShowAge: true }, { 'after-text': '<b class="own" />' })
    expect(w.find('.own').exists()).toBe(true)
  })
})

describe('FlotoDueDatePicker — the compact view', () => {
  it('shows a running hourglass while the due date is ahead', () => {
    const w = factory({ compactView: true })
    expect(w.find('.icon-hourglass').exists()).toBe(true)
    expect(w.find('.icon-hourglass-full').exists()).toBe(false)
  })

  it('shows a spent hourglass once overdue', () => {
    const w = factory({ compactView: true, modelValue: NOW - 60000 })
    expect(w.find('.icon-hourglass-full').exists()).toBe(true)
  })

  it('colours the hourglass by how the clock is doing', () => {
    expect(factory({ compactView: true }).find('.icon-hourglass').attributes('style')).toContain(
      'var(--secondary-green)'
    )
    const late = factory({ compactView: true, modelValue: NOW - 1 })
    expect(late.find('.icon-hourglass-full').attributes('style')).toContain('var(--secondary-red)')
  })

  it('spells the state out in the tooltip', () => {
    expect(factory({ compactView: true }).text()).toContain('prefix_due_in')
  })

  it('gives the caller a place to add to the tooltip', () => {
    const w = factory({ compactView: true }, { 'after-text': '<b class="own" />' })
    expect(w.find('.own').exists()).toBe(true)
  })

  it('is skipped when an age was asked for', () => {
    const w = factory({ compactView: true, isShowAge: true })
    expect(w.find('.icon-hourglass').exists()).toBe(false)
  })
})

describe('FlotoDueDatePicker — the full view', () => {
  it('shows a clock to click', () => {
    expect(factory().find('.icon-clock').exists()).toBe(true)
  })

  it('colours the clock by how the clock is doing', () => {
    expect(factory().find('.icon-clock').attributes('style')).toContain('var(--secondary-green)')
  })

  it('offers a pencil to change the date', () => {
    expect(factory().find('.icon-pencil').exists()).toBe(true)
  })

  it('offers no pencil on a locked field', () => {
    expect(factory({ disabled: true }).find('.icon-pencil').exists()).toBe(false)
  })

  it('offers no pencil when the caller hides it', () => {
    expect(factory({ showIcon: false }).find('.icon-pencil').exists()).toBe(false)
  })

  it('shows the clock as clickable while it is editable', () => {
    expect(factory().find('a').classes()).toContain('cursor-pointer')
  })

  it('shows the clock as inert when locked', () => {
    expect(factory({ disabled: true }).find('a').classes()).toContain('cursor-default')
  })

  it('gives the caller places to add text before and after', () => {
    const w = factory(
      {},
      { 'before-text': '<b class="pre" />', 'after-text': '<i class="post" />' }
    )
    expect(w.find('.pre').exists()).toBe(true)
    expect(w.find('.post').exists()).toBe(true)
  })

  it('spaces itself from what follows by default', () => {
    expect(factory().find('.mr-4').exists()).toBe(true)
  })

  it('drops that spacing when the caller says so', () => {
    expect(factory({ useMargin: false }).find('.mr-4').exists()).toBe(false)
  })
})

describe('FlotoDueDatePicker — the dropdown form', () => {
  it('reads as a dropdown trigger', () => {
    expect(factory({ asDropdown: true }).find('.dropdown-trigger').exists()).toBe(true)
  })

  it('backs the clock in green while the due date is ahead', () => {
    expect(factory({ asDropdown: true }).find('.bg-secondary-green').exists()).toBe(true)
  })

  it('backs the clock in red once overdue', () => {
    const w = factory({ asDropdown: true, modelValue: NOW - 60000 })
    expect(w.find('.bg-secondary-red').exists()).toBe(true)
  })

  it('backs the clock in grey while the counter is stopped', () => {
    const w = factory({ asDropdown: true, modelValue: -NOW })
    expect(w.find('.bg-neutral-light').exists()).toBe(true)
  })

  it('turns the clock white against that background', () => {
    expect(factory({ asDropdown: true }).find('.icon-clock').classes()).toContain('text-white')
  })

  it('drops the panel styling for a secondary trigger', () => {
    const w = factory({ asDropdown: true, type: 'secondary' })
    expect(w.find('.secondary-trigger').exists()).toBe(true)
    expect(w.find('.rounded.p-0').exists()).toBe(false)
  })

  it('is a plain row when it is not a dropdown', () => {
    expect(factory().find('.dropdown-trigger').exists()).toBe(false)
  })
})

describe('FlotoDueDatePicker — changing the date', () => {
  it('shows no date picker until the clock is clicked', () => {
    expect(factory().find('.date-picker').exists()).toBe(false)
  })

  it('opens the date picker on the clock', async () => {
    const w = factory()
    await w.find('a').trigger('click')
    expect(w.find('.date-picker').exists()).toBe(true)
  })

  it('opens the date picker on the pencil', async () => {
    const w = factory()
    await w.find('.icon-pencil').trigger('click')
    expect(w.find('.date-picker').exists()).toBe(true)
  })

  it('stays shut on a locked field', async () => {
    const w = factory({ disabled: true })
    await w.find('a').trigger('click')
    expect(w.find('.date-picker').exists()).toBe(false)
  })

  it('offers the current date to change', async () => {
    const w = factory()
    await w.find('a').trigger('click')
    expect(w.findComponent({ name: 'FlotoDatePicker' }).props('modelValue')).toBe(NOW + 60000)
  })

  // A due date is a deadline, so it lands at the end of the chosen day.
  it('picks whole days, ending at midnight', async () => {
    const w = factory()
    await w.find('a').trigger('click')
    const dp = w.findComponent({ name: 'FlotoDatePicker' })
    expect(dp.props('showTime')).toBe(false)
    expect(dp.props('endOfDay')).toBe(true)
  })

  it('takes the chosen date and closes', async () => {
    const w = factory()
    await w.find('a').trigger('click')
    await w.findComponent({ name: 'FlotoDatePicker' }).vm.$emit('change', NOW + 5000)
    expect(w.emitted('update:modelValue').at(-1)).toEqual([NOW + 5000])
    expect(w.emitted('selected').at(-1)).toEqual([NOW + 5000])
    expect(w.find('.date-picker').exists()).toBe(false)
  })

  it('closes without changing anything when the picker is dismissed', async () => {
    const w = factory()
    await w.find('a').trigger('click')
    await w.findComponent({ name: 'FlotoDatePicker' }).vm.$emit('blur')
    expect(w.find('.date-picker').exists()).toBe(false)
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('lets a caller slot open the picker too', async () => {
    const w = mount(DueDatePicker, {
      props: { modelValue: NOW, moduleName: 'request' },
      slots: { 'before-text': '<button class="own" @click="params.toggle()" />' },
      global: { stubs },
    })
    await w.find('.own').trigger('click')
    expect(st(w).isDatepickerOpen).toBe(true)
  })
})
