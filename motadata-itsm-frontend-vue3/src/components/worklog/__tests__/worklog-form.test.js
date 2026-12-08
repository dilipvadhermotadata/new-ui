import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, groups: [10] } },
  }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: {
      value: [
        { id: 1, groups: [10] },
        { id: 2, groups: [20] },
      ],
    },
  }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@/constants', () => ({
  default: { PROJECT: 'project', TASK: 'task' },
}))

vi.mock('@/filters/duration', () => ({ default: (v) => `${v}ms` }))

import WorklogForm from '../worklog-form.vue'

const resetForm = vi.fn()

const defaultWorklog = {
  technicianId: 1,
  timeBasedWorkLog: false,
  timeRange: { startTime: null, endTime: null },
  description: '',
}

const defaultProps = {
  worklog: { ...defaultWorklog },
  resource: { moduleName: 'request', groupId: 10 },
  customRules: {},
  resetForm,
}

describe('WorklogForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mount(WorklogForm, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('isDisabled returns false when no allowedWorklogAccess rule', () => {
    const wrapper = mount(WorklogForm, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(false)
  })

  it('isDisabled returns true when allowedWorklogAccess is technicianId', () => {
    const wrapper = mount(WorklogForm, {
      props: { ...defaultProps, customRules: { allowedWorklogAccess: 'technicianId' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(true)
  })

  it('isRequesterPicker is false when no project license', () => {
    const wrapper = mount(WorklogForm, {
      props: { ...defaultProps, resource: { moduleName: 'project', groupId: 0 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isRequesterPicker).toBe(false)
  })

  it('allowedTechnicianGroupIds returns 0 when no rule', () => {
    const wrapper = mount(WorklogForm, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.allowedTechnicianGroupIds).toBe(0)
  })

  it('handleToggleTimer returns early when worklog has id', () => {
    const wrapper = mount(WorklogForm, {
      props: { ...defaultProps, worklog: { ...defaultWorklog, id: 123 } },
    })
    const state = wrapper.vm.$.setupState
    state.handleToggleTimer()
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('handleToggleTimer calls resetForm and emits change', async () => {
    const wrapper = mount(WorklogForm, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleToggleTimer()
    expect(resetForm).toHaveBeenCalled()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('calculateTimeTaken emits change when start and end time set', async () => {
    const worklog = {
      ...defaultWorklog,
      timeRange: { startTime: 1000000, endTime: 1060000 },
    }
    const wrapper = mount(WorklogForm, {
      props: { ...defaultProps, worklog },
    })
    const state = wrapper.vm.$.setupState
    state.calculateTimeTaken()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('calculateTimeTaken does not emit when startTime is null', async () => {
    const wrapper = mount(WorklogForm, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // initial watcher fires with null startTime
    state.calculateTimeTaken()
    // emitted change should not happen for null times
    // (may have been called by watcher with values — just verify no new call)
    const prevCount = (wrapper.emitted('change') || []).length
    state.calculateTimeTaken()
    expect((wrapper.emitted('change') || []).length).toBe(prevCount)
  })
})
