import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive } from 'vue'
import { mount } from '@vue/test-utils'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return { allowReopen: ref(true), taskStatus: ref([]) }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ taskStatus: ctl.taskStatus }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ allowUserToReopenClosedTasks: ctl.allowReopen }),
}))

const { SliderStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    SliderStub: defineComponent({
      name: 'SliderPicker',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      setup: () => () => h('div', { class: 'slider' }),
    }),
  }
})
vi.mock('@/components/numeric-slider/slider-picker.vue', () => ({
  __esModule: true,
  default: SliderStub,
}))

import ProjectTaskForm from '../project-task-form.vue'

const wrappers = []
const resource = { id: 1 }
const makeTask = (over = {}) =>
  reactive({
    id: 7,
    name: 'Phase 1',
    duration: 5,
    statusId: 1,
    completion: 40,
    timeRange: { startTime: 1000, endTime: 2000 },
    ...over,
  })

function mountForm(task, type = 'summary_task') {
  const wrapper = mount(ProjectTaskForm, { props: { task, resource, type } })
  wrappers.push(wrapper)
  return wrapper
}

describe('ProjectTaskForm behaviour', () => {
  beforeEach(() => {
    ctl.allowReopen.value = true
    ctl.taskStatus.value = [
      { key: 1, systemName: 'Open' },
      { key: 2, systemName: 'Closed' },
    ]
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('renders no fields for a plain task', () => {
    expect(mountForm(makeTask(), 'task').findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(
      0
    )
  })

  it('a new summary task only asks for a subject, and edits write to the task', async () => {
    const task = makeTask({ id: undefined })
    const wrapper = mountForm(task)
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items).toHaveLength(1)
    expect(items[0].attributes('id')).toBe('subject-input')
    expect(items[0].attributes('rules')).toBe('required|min:1|max:100')
    await emitModel(wrapper, 'FlotoFormItem', 'Renamed')
    expect(task.name).toBe('Renamed')
  })

  it('an existing summary task adds read-only duration, dates and completion', async () => {
    const task = makeTask()
    const wrapper = mountForm(task)
    const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((i) => i.attributes('id'))
    expect(ids).toEqual([
      'subject-input',
      'duration-input',
      'start-date-picker',
      'end-date-picker',
      'completion-picker',
    ])
    expect(wrapper.find('#duration-input').attributes('label')).toBe('tc:duration_days')
    expect(wrapper.find('#duration-days-input').attributes('disabled')).toBeDefined()

    await emitModel(wrapper, 'FlotoDatePicker', 1500, { index: 0 })
    await emitModel(wrapper, 'FlotoDatePicker', 2500, { index: 1 })
    expect(task.timeRange).toEqual({ startTime: 1500, endTime: 2500 })

    await emitModel(wrapper, 'SliderPicker', 75)
    expect(task.completion).toBe(75)
    await emitModel(wrapper, 'FlotoFormItem', 80, { index: 4 })
    expect(task.completion).toBe(80)
  })

  describe('reopen guard and change relay', () => {
    it.each([
      [false, 2, true],
      [true, 2, false],
      [false, 1, false],
      [false, 99, false],
    ])('allowReopen=%s statusId=%s disables reopening=%s', (allow, statusId, expected) => {
      ctl.allowReopen.value = allow
      const wrapper = mountForm(makeTask({ statusId }), 'task')
      expect(wrapper.vm.isDisabledUserToReopenClosedTasks).toBe(expected)
    })

    it('treats a status without a systemName as not closed', () => {
      ctl.allowReopen.value = false
      ctl.taskStatus.value = [{ key: 3 }]
      expect(
        mountForm(makeTask({ statusId: 3 }), 'task').vm.isDisabledUserToReopenClosedTasks
      ).toBe(false)
    })

    it('resetForm relays the form data as a change event', () => {
      const wrapper = mountForm(makeTask(), 'task')
      wrapper.vm.resetForm({ subject: 'x' })
      expect(wrapper.emitted('change')).toEqual([[{ subject: 'x' }]])
    })
  })
})
