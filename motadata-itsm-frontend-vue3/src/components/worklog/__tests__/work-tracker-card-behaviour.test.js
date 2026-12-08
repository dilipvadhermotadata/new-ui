import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref, KeepAlive } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 7, userType: 'technician' } } }),
}))
vi.mock('@/utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))

const access = vi.hoisted(() => ({ allowed: true }))
vi.mock('../worklog-access', () => ({ isWorklogAddAllowed: () => access.allowed }))

const api = vi.hoisted(() => ({
  getWorklogApi: vi.fn(),
  createWorklogApi: vi.fn(),
  updateWorklogApi: vi.fn(),
}))
vi.mock('../api', () => api)

import WorkTrackerCard from '../work-tracker-card.vue'
import Bus from '@/utils/emitter'

const log = (id, state, over = {}) => ({
  id,
  technicianId: 7,
  description: `d${id}`,
  timeBasedWorkLog: true,
  workLogState: state,
  timeTaken: 65000,
  ...over,
})

let wrappers = []
let errors = []
const formSubmit = vi.fn()

const FlotoFormStub = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup(_, { slots, expose }) {
    expose({ submit: formSubmit })
    return () => h('form', slots.default?.())
  },
})
const WorkLogFormStub = defineComponent({
  name: 'WorkLogForm',
  props: ['worklog', 'groupId', 'resource', 'resetForm', 'hideTimeToggle', 'fullWidthTechnician'],
  setup: () => () => h('div', { class: 'wl-form' }),
})
const HistoryStub = defineComponent({
  name: 'WorkLogContainer',
  props: ['resourceId', 'moduleName', 'resource', 'disabled', 'customRules'],
  emits: ['refresh-worklog'],
  setup: () => () => h('div', { class: 'history' }),
})

const hide = vi.fn()
const mountCard = (props = {}, { keepAlive = false } = {}) => {
  const show = ref(true)
  const card = () =>
    h(WorkTrackerCard, {
      resource: { id: 1, groupId: 5 },
      resourceId: 1,
      moduleName: 'task',
      ...props,
    })
  const Host = defineComponent({
    setup: () => () => (keepAlive ? h(KeepAlive, null, show.value ? [card()] : [h('i')]) : card()),
  })
  const wrapper = mount(Host, {
    attachTo: document.body,
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        DetailCard: slotStub('DetailCard'),
        MTooltip: slotStub('MTooltip'),
        FlotoDeleteBtn: slotStub('FlotoDeleteBtn'),
        FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide } } }),
        MModal: slotStub('MModal'),
        FlotoForm: FlotoFormStub,
        WorkLogForm: WorkLogFormStub,
        WorkLogContainer: HistoryStub,
      },
    },
  })
  wrappers.push(wrapper)
  return { wrapper, show }
}

const card = (w) => w.findComponent(WorkTrackerCard)
const state = (w) => card(w).vm.$.setupState
const btn = (w, label) => w.find(`[aria-label="${label}"]`)

beforeEach(() => {
  vi.useFakeTimers()
  errors = []
  access.allowed = true
  Object.values(api).forEach((f) => f.mockReset())
  api.getWorklogApi.mockResolvedValue({ items: [] })
  api.createWorklogApi.mockResolvedValue({})
  api.updateWorklogApi.mockResolvedValue({})
  formSubmit.mockClear()
  hide.mockClear()
  Bus.emit.mockClear()
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
  expect(errors).toEqual([])
})

describe('trackers list', () => {
  it('keeps only in-progress timers and shows state and elapsed time', async () => {
    api.getWorklogApi.mockResolvedValue({
      items: [
        log(1, 'start'),
        log(2, 'pause', { description: '' }),
        log(3, 'stop'),
        log(4, 'start', { timeBasedWorkLog: false }),
      ],
    })
    const { wrapper } = mountCard()
    await flushPromises()
    expect(wrapper.text()).toContain('00:01:05')
    expect(wrapper.text()).toContain('running')
    expect(wrapper.text()).toContain('paused')
    expect(wrapper.text()).toContain('d1')
    expect(state(wrapper).trackers.map((t) => t.id)).toEqual([1, 2])
    expect(wrapper.find('[aria-label="pause"]').exists()).toBe(true)
  })

  it('treats a missing items list and a failed fetch as no timers', async () => {
    api.getWorklogApi.mockResolvedValueOnce({})
    const { wrapper } = mountCard()
    await flushPromises()
    expect(wrapper.text()).toContain('00:00:00')
    api.getWorklogApi.mockRejectedValueOnce(new Error('x'))
    await state(wrapper).refreshActiveWorklog()
    expect(state(wrapper).trackers).toEqual([])
    expect(btn(wrapper, 'start').exists()).toBe(true)
  })

  it('clamps negative or missing elapsed time to zero', () => {
    const { wrapper } = mountCard()
    expect(state(wrapper).formatElapsed(-5)).toBe('00:00:00')
    expect(state(wrapper).formatElapsed(undefined)).toBe('00:00:00')
    expect(state(wrapper).formatElapsed(3661000)).toBe('01:01:01')
  })

  it('ticks only running timers each second', async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start'), log(2, 'pause')] })
    const { wrapper } = mountCard()
    await flushPromises()
    vi.advanceTimersByTime(3000)
    await wrapper.vm.$nextTick()
    const [run, paused] = state(wrapper).trackers
    expect(run.elapsed).toBe(68000)
    expect(paused.elapsed).toBe(65000)
  })

  it('stops ticking while parked in a KeepAlive and resumes on activation', async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start')] })
    const { wrapper, show } = mountCard({}, { keepAlive: true })
    await flushPromises()
    const tk = state(wrapper).trackers[0]
    show.value = false
    await wrapper.vm.$nextTick()
    vi.advanceTimersByTime(2000)
    expect(tk.elapsed).toBe(65000)
    show.value = true
    await wrapper.vm.$nextTick()
    vi.advanceTimersByTime(2000)
    expect(tk.elapsed).toBe(67000)
  })

  it('stops its interval on unmount', async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start')] })
    const { wrapper } = mountCard()
    await flushPromises()
    const tk = state(wrapper).trackers[0]
    wrapper.unmount()
    wrappers = []
    vi.advanceTimersByTime(3000)
    expect(tk.elapsed).toBe(65000)
  })
})

describe('timer actions', () => {
  const twoTimers = async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start'), log(2, 'pause')] })
    const m = mountCard()
    await flushPromises()
    return m
  }

  it('pause writes the new state, reloads and tells the history list', async () => {
    const { wrapper } = await twoTimers()
    await btn(wrapper, 'pause').trigger('click')
    await flushPromises()
    expect(api.updateWorklogApi).toHaveBeenCalledWith(
      'task',
      1,
      expect.objectContaining({ id: 1, workLogState: 'pause' })
    )
    expect(api.getWorklogApi).toHaveBeenCalledTimes(2)
    expect(Bus.emit).toHaveBeenCalledWith('refresh-worklog-list')
  })

  it('resuming pauses the running timer first, then starts the chosen one', async () => {
    const { wrapper } = await twoTimers()
    await btn(wrapper, 'start').trigger('click')
    await flushPromises()
    expect(api.updateWorklogApi.mock.calls.map((c) => [c[2].id, c[2].workLogState])).toEqual([
      [1, 'pause'],
      [2, 'start'],
    ])
  })

  it('stop confirms through the delete button and writes stop', async () => {
    const { wrapper } = await twoTimers()
    await wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[0].vm.$emit('confirm')
    await flushPromises()
    expect(api.updateWorklogApi).toHaveBeenCalledWith(
      'task',
      1,
      expect.objectContaining({ id: 1, workLogState: 'stop' })
    )
  })

  it('ignores a second click while that timer is mid-write', async () => {
    const { wrapper } = await twoTimers()
    let release
    api.updateWorklogApi.mockReturnValue(new Promise((r) => (release = r)))
    const tk = state(wrapper).trackers[0]
    state(wrapper).pauseTracker(tk)
    await state(wrapper).pauseTracker(tk)
    expect(api.updateWorklogApi).toHaveBeenCalledTimes(1)
    release({})
    await flushPromises()
  })

  it('releases the busy lock when the write fails', async () => {
    const { wrapper } = await twoTimers()
    api.updateWorklogApi.mockRejectedValueOnce(new Error('nope'))
    const tk = state(wrapper).trackers[0]
    await expect(state(wrapper).pauseTracker(tk)).rejects.toThrow('nope')
    expect(state(wrapper).isBusy(tk)).toBe(false)
  })

  it('disables the timer buttons when the card is disabled', async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start')] })
    const { wrapper } = mountCard({ disabled: true })
    await flushPromises()
    expect(btn(wrapper, 'pause').attributes('disabled')).toBeDefined()
    expect(btn(wrapper, 'stop').attributes('disabled')).toBeDefined()
  })
})

describe('adding worklogs', () => {
  it('hides every add control without add access', async () => {
    access.allowed = false
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start')] })
    const { wrapper } = mountCard()
    await flushPromises()
    expect(btn(wrapper, 'add_work_log').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('add_tracker')
    access.allowed = false
    api.getWorklogApi.mockResolvedValue({ items: [] })
    const empty = mountCard()
    await flushPromises()
    expect(empty.wrapper.find('[aria-label="start"]').exists()).toBe(false)
  })

  it('manual log: header + opens the drawer with a non-timer model, Add submits the form', async () => {
    const { wrapper } = mountCard()
    await btn(wrapper, 'add_work_log').trigger('click')
    expect(state(wrapper).addOpen).toBe(true)
    expect(state(wrapper).newWorklog).toMatchObject({ timeBasedWorkLog: false, technicianId: 7 })
    expect(state(wrapper).newWorklog.workLogState).toBeUndefined()
    const add = wrapper
      .findAll('button, div')
      .find((e) => e.text() === 'add' && e.classes().includes('stub-MButton'))
    await add.trigger('click')
    expect(formSubmit).toHaveBeenCalled()
  })

  it('cancel in the drawer hides it', async () => {
    const { wrapper } = mountCard()
    const cancel = wrapper.findAll('.stub-MButton').find((e) => e.text() === 'cancel')
    await cancel.trigger('click')
    expect(hide).toHaveBeenCalled()
  })

  it('submitting a manual log creates it without touching running timers', async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start')] })
    const { wrapper } = mountCard()
    await flushPromises()
    await btn(wrapper, 'add_work_log').trigger('click')
    wrapper.findAllComponents({ name: 'FlotoForm' })[0].vm.$emit('submit')
    await flushPromises()
    expect(api.updateWorklogApi).not.toHaveBeenCalled()
    expect(api.createWorklogApi).toHaveBeenCalledWith(
      'task',
      1,
      expect.objectContaining({ timeBasedWorkLog: false })
    )
    expect(state(wrapper).addOpen).toBe(false)
    expect(Bus.emit).toHaveBeenCalledWith('refresh-worklog-list')
  })

  it('start timer: opens the modal, pauses running timers, then creates a started one', async () => {
    api.getWorklogApi.mockResolvedValue({ items: [log(1, 'start')] })
    const { wrapper } = mountCard()
    await flushPromises()
    await wrapper
      .findAll('.stub-MButton')
      .find((e) => e.text().includes('add_tracker'))
      .trigger('click')
    expect(state(wrapper).timerOpen).toBe(true)
    wrapper.findAllComponents({ name: 'FlotoForm' })[1].vm.$emit('submit')
    await flushPromises()
    expect(api.updateWorklogApi).toHaveBeenCalledWith(
      'task',
      1,
      expect.objectContaining({ id: 1, workLogState: 'pause' })
    )
    expect(api.createWorklogApi).toHaveBeenCalledWith(
      'task',
      1,
      expect.objectContaining({ timeBasedWorkLog: true, workLogState: 'start' })
    )
    expect(api.updateWorklogApi.mock.invocationCallOrder[0]).toBeLessThan(
      api.createWorklogApi.mock.invocationCallOrder[0]
    )
    expect(state(wrapper).timerOpen).toBe(false)
  })

  it('the empty-state play button opens the timer modal; footer submits its form', async () => {
    const { wrapper } = mountCard()
    await flushPromises()
    await btn(wrapper, 'start').trigger('click')
    expect(state(wrapper).timerOpen).toBe(true)
    const footer = wrapper.findAll('.stub-MButton').find((e) => e.text() === 'start_timer')
    await footer.trigger('click')
    expect(formSubmit).toHaveBeenCalled()
  })

  it('a second submit while saving is ignored and a failure resets saving', async () => {
    const { wrapper } = mountCard()
    await flushPromises()
    let release
    api.createWorklogApi.mockReturnValueOnce(new Promise((r) => (release = r)))
    const first = state(wrapper).submitWorklog()
    await state(wrapper).submitWorklog()
    expect(api.createWorklogApi).toHaveBeenCalledTimes(1)
    release({})
    await first
    api.createWorklogApi.mockRejectedValueOnce(new Error('bad'))
    await expect(state(wrapper).submitWorklog()).rejects.toThrow('bad')
    expect(state(wrapper).saving).toBe(false)
  })

  it('merges the form-supplied model into the worklog before saving', async () => {
    const { wrapper } = mountCard()
    await btn(wrapper, 'add_work_log').trigger('click')
    wrapper.findAllComponents({ name: 'WorkLogForm' })[0].props('resetForm')({
      description: 'typed',
    })
    wrapper.findAllComponents({ name: 'FlotoForm' })[0].vm.$emit('submit')
    await flushPromises()
    expect(api.createWorklogApi).toHaveBeenCalledWith(
      'task',
      1,
      expect.objectContaining({ description: 'typed' })
    )
  })

  it('timer modal closes only when the mask itself is clicked', async () => {
    const { wrapper } = mountCard()
    await btn(wrapper, 'start').trigger('click')
    await wrapper.vm.$nextTick()
    document.body.click()
    expect(state(wrapper).timerOpen).toBe(true)
    const mask = document.createElement('div')
    mask.className = 'pa-timer-modal'
    document.body.appendChild(mask)
    mask.click()
    await wrapper.vm.$nextTick()
    expect(state(wrapper).timerOpen).toBe(false)
    mask.remove()
    state(wrapper).timerOpen = true
    await wrapper.vm.$nextTick()
    state(wrapper).timerOpen = false
    await wrapper.vm.$nextTick()
    document.body.click()
    expect(state(wrapper).timerOpen).toBe(false)
  })
})

describe('work history drawer', () => {
  it('mounts the history list only after the drawer finishes opening', async () => {
    const { wrapper } = mountCard({
      historyResource: { id: 99 },
      disabled: true,
      customRules: { a: 1 },
    })
    await wrapper
      .findAll('.stub-MButton')
      .find((e) => e.text().includes('work_history'))
      .trigger('click')
    expect(state(wrapper).workHistoryOpen).toBe(true)
    expect(wrapper.findComponent({ name: 'WorkLogContainer' }).exists()).toBe(false)
    wrapper.findAllComponents({ name: 'FlotoDrawer' })[0].vm.$emit('after-open-change', true)
    await wrapper.vm.$nextTick()
    const history = wrapper.findComponent({ name: 'WorkLogContainer' })
    expect(history.props()).toMatchObject({
      resourceId: 1,
      moduleName: 'task',
      resource: { id: 99 },
      disabled: true,
      customRules: { a: 1 },
    })
    api.getWorklogApi.mockClear()
    history.vm.$emit('refresh-worklog')
    await flushPromises()
    expect(api.getWorklogApi).toHaveBeenCalled()
    wrapper.findAllComponents({ name: 'FlotoDrawer' })[0].vm.$emit('after-open-change', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'WorkLogContainer' }).exists()).toBe(false)
  })
})
