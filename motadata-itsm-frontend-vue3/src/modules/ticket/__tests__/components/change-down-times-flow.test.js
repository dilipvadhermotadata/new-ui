import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

let nextId = 0

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a?.item ? `${k}:${a.item}` : k), tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: () => `g${++nextId}` }))
vi.mock('@/filters/datetime', () => ({ default: (v) => (v ? `dt:${v}` : '') }))

import ChangeDownTimes from '../../components/change-down-times/change-down-times.vue'
import DownTimeItem from '../../components/change-down-times/down-time-item.vue'
import DownTimeForm from '../../components/change-down-times/down-time-form.vue'

const RESOURCE = { rollOutDateStartTime: 1000, rollOutDateEndTime: 9000 }

const stubs = {
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    name: 'MButton',
    props: ['type'],
    template: '<button :type="type"><slot /></button>',
  },
  MInput: {
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="input" />',
  },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /></form>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['modelValue', 'label', 'rules'],
    emits: ['update:modelValue'],
    template: '<div class="form-item"><slot /></div>',
  },
  FlotoFormItemReadOnly: {
    name: 'FlotoFormItemReadOnly',
    props: ['label'],
    template: '<div class="read-only"><slot /></div>',
  },
  FlotoDatePicker: {
    name: 'FlotoDatePicker',
    props: ['modelValue', 'minDate', 'maxDate', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="date-picker" />',
  },
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    template: '<span class="delete-btn" @click="$emit(\'confirm\')"><slot name="trigger" /></span>',
  },
}

const st = (w) => w.vm.$.setupState

beforeEach(() => {
  nextId = 0
  vi.clearAllMocks()
})

// ── ChangeDownTimes ──────────────────────────────────────────────────────────

const mountList = (props = {}) =>
  mount(ChangeDownTimes, {
    props: { resource: RESOURCE, downTimeSchedule: [], ...props },
    global: { stubs, mocks: { $t: (k) => k } },
  })

const SCHEDULES = [
  { startTime: 2000, endTime: 3000, description: 'Patch window' },
  { startTime: 4000, endTime: 5000 },
]

describe('ChangeDownTimes — listing', () => {
  it('gives each incoming schedule a local id', () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    expect(st(w).schedules.map((s) => s.guid)).toEqual(['g1', 'g2'])
  })

  it('renders one row per schedule, numbered from one', () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    const items = w.findAllComponents(DownTimeItem)
    expect(items).toHaveLength(2)
    expect(items[0].props('count')).toBe(1)
    expect(items[1].props('count')).toBe(2)
  })

  it('re-ids the rows when the parent replaces the list', async () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    await w.setProps({ downTimeSchedule: [{ startTime: 7000, endTime: 8000 }] })
    expect(st(w).schedules).toHaveLength(1)
    expect(st(w).schedules[0].startTime).toBe(7000)
  })

  it('hides the add link in read-only mode', () => {
    expect(mountList({ disabled: true }).find('a').exists()).toBe(false)
  })

  it('passes the disabled flag down to each row', () => {
    const w = mountList({ downTimeSchedule: SCHEDULES, disabled: true })
    expect(w.findAllComponents(DownTimeItem)[0].props('disabled')).toBe(true)
  })
})

describe('ChangeDownTimes — editing and removing', () => {
  it('replaces an existing schedule in place', async () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    await w
      .findAllComponents(DownTimeItem)[0]
      .vm.$emit('submit', { guid: 'g1', startTime: 2500, endTime: 3500 })
    const emitted = w.emitted('change')[0][0]
    expect(emitted).toHaveLength(2)
    expect(emitted[0]).toEqual({ guid: 'g1', startTime: 2500, endTime: 3500 })
    expect(emitted[1].startTime).toBe(4000)
  })

  it('replaces the last schedule without dropping the earlier ones', async () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    await w.findAllComponents(DownTimeItem)[1].vm.$emit('submit', { guid: 'g2', startTime: 4500 })
    const emitted = w.emitted('change')[0][0]
    expect(emitted).toHaveLength(2)
    expect(emitted[1].startTime).toBe(4500)
  })

  it('appends rather than replacing when the id is unknown', async () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    await w.findAllComponents(DownTimeItem)[0].vm.$emit('submit', { guid: 'nope', startTime: 1 })
    expect(w.emitted('change')[0][0]).toHaveLength(3)
  })

  it('drops the removed schedule', async () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    await w.findAllComponents(DownTimeItem)[0].vm.$emit('remove', { guid: 'g1' })
    const emitted = w.emitted('change')[0][0]
    expect(emitted).toHaveLength(1)
    expect(emitted[0].guid).toBe('g2')
  })

  it('leaves the list alone when the removed id is unknown', async () => {
    const w = mountList({ downTimeSchedule: SCHEDULES })
    await w.findAllComponents(DownTimeItem)[0].vm.$emit('remove', { guid: 'nope' })
    expect(w.emitted('change')[0][0]).toHaveLength(2)
  })
})

// ── DownTimeItem ─────────────────────────────────────────────────────────────

const mountItem = (props = {}) =>
  mount(DownTimeItem, {
    props: {
      resource: RESOURCE,
      schedule: { guid: 'g1', startTime: 2000, endTime: 3000, description: 'Patch window' },
      count: 1,
      ...props,
    },
    global: { stubs, mocks: { $t: (k) => k } },
  })

describe('DownTimeItem', () => {
  it('offers no edit or delete in read-only mode', () => {
    const w = mountItem({ disabled: true })
    expect(w.find('button').exists()).toBe(false)
    expect(w.find('.delete-btn').exists()).toBe(false)
  })

  it('reports the whole schedule when removed', async () => {
    const w = mountItem()
    await w.find('.delete-btn').trigger('click')
    expect(w.emitted('remove')[0][0]).toMatchObject({ guid: 'g1', startTime: 2000 })
  })

  it('names what is being removed in the confirmation', () => {
    expect(mountItem().findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
      'confirm_remove_item:down_time'
    )
  })
})

// ── DownTimeForm ─────────────────────────────────────────────────────────────

const mountForm = (props = {}) =>
  mount(DownTimeForm, {
    props: { resource: RESOURCE, ...props },
    global: { stubs, mocks: { $t: (k) => k } },
  })

describe('DownTimeForm', () => {
  // every field binds v-model straight onto the reactive formData
  const dateFields = (w) => w.findAllComponents({ name: 'FlotoDatePicker' })
  const formItems = (w) => w.findAllComponents({ name: 'FlotoFormItem' })

  it('records the start date the user picks', async () => {
    const w = mountForm()
    await dateFields(w)[0].vm.$emit('update:modelValue', 2500)
    expect(st(w).formData.startTime).toBe(2500)
  })

  it('records the end date the user picks', async () => {
    const w = mountForm()
    await dateFields(w)[1].vm.$emit('update:modelValue', 3500)
    expect(st(w).formData.endTime).toBe(3500)
  })

  it('records the description', async () => {
    const w = mountForm()
    await formItems(w).at(-1).vm.$emit('update:modelValue', 'Planned patching')
    expect(st(w).formData.description).toBe('Planned patching')
  })

  it('keeps the outer form items in step with the pickers', async () => {
    const w = mountForm()
    await formItems(w)[0].vm.$emit('update:modelValue', 2600)
    expect(st(w).formData.startTime).toBe(2600)
  })

  it('submits every field the user filled in', async () => {
    const w = mountForm({ schedule: { guid: 'g1' } })
    await dateFields(w)[0].vm.$emit('update:modelValue', 2000)
    await dateFields(w)[1].vm.$emit('update:modelValue', 3000)
    await formItems(w).at(-1).vm.$emit('update:modelValue', 'Planned patching')
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')[0][0]).toMatchObject({
      guid: 'g1',
      startTime: 2000,
      endTime: 3000,
      description: 'Planned patching',
    })
  })

  it('validates the end date against the rollout window too', () => {
    expect(formItems(mountForm())[1].props('rules')).toMatchObject({
      required: true,
      min_date: 1000,
      max_date: 9000,
    })
  })

  it('starts blank for a new schedule', () => {
    expect(st(mountForm()).formData).toEqual({})
  })

  it('starts from the schedule being edited', () => {
    const w = mountForm({ schedule: { guid: 'g1', startTime: 2000, endTime: 3000 } })
    expect(st(w).formData).toMatchObject({ guid: 'g1', startTime: 2000, endTime: 3000 })
  })

  it('follows the schedule when the parent replaces it', async () => {
    const w = mountForm({ schedule: { startTime: 2000 } })
    await w.setProps({ schedule: { startTime: 5000, endTime: 6000 } })
    expect(st(w).formData).toMatchObject({ startTime: 5000, endTime: 6000 })
  })

  it('bounds both date pickers by the rollout window', () => {
    const pickers = mountForm().findAllComponents({ name: 'FlotoDatePicker' })
    pickers.forEach((p) => {
      expect(p.props('minDate')).toBe(1000)
      expect(p.props('maxDate')).toBe(9000)
    })
  })

  it('validates both dates against the rollout window', () => {
    const items = mountForm().findAllComponents({ name: 'FlotoFormItem' })
    expect(items[0].props('rules')).toMatchObject({
      required: true,
      min_date: 1000,
      max_date: 9000,
    })
  })

  it('submits the edited values', async () => {
    const w = mountForm({ schedule: { guid: 'g1', startTime: 2000 } })
    st(w).formData.endTime = 3000
    await w.find('form').trigger('submit')
    expect(w.emitted('submit')[0][0]).toMatchObject({ guid: 'g1', startTime: 2000, endTime: 3000 })
  })

  it('offers a cancel that reports upward', async () => {
    const w = mountForm()
    await w.findAll('button')[1].trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
  })

  it('hides both actions in read-only mode', () => {
    expect(mountForm({ disabled: true }).findAll('button')).toHaveLength(0)
  })

  it('disables both date pickers in read-only mode', () => {
    mountForm({ disabled: true })
      .findAllComponents({ name: 'FlotoDatePicker' })
      .forEach((p) => expect(p.props('disabled')).toBe(true))
  })
})
