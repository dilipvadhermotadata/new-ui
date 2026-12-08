import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../knowledge-api', () => ({
  getKbReviewScheduleApi: vi.fn().mockResolvedValue({ id: 1, frequency: 'monthly' }),
  createKbReviewScheduleApi: vi.fn().mockResolvedValue({ id: 1, frequency: 'monthly' }),
  updateKbReviewScheduleApi: vi.fn().mockResolvedValue({ id: 1, frequency: 'once' }),
  deleteKbReviewScheduleApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({ initUserGroups: vi.fn().mockResolvedValue() }),
}))
vi.mock('@components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div class="monthly-stub" />' },
}))
vi.mock('@components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div class="once-stub" />' },
}))

import KnowledgeReviewScheduler from '../knowledge-review-scheduler.vue'
import {
  getKbReviewScheduleApi,
  createKbReviewScheduleApi,
  updateKbReviewScheduleApi,
  deleteKbReviewScheduleApi,
} from '../../knowledge-api'

const baseProps = { item: { id: 1, name: 'KB-1' }, resourceId: 5 }

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  getKbReviewScheduleApi.mockResolvedValue({ id: 1, frequency: 'monthly' })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('KnowledgeReviewScheduler', () => {
  it('renders the trigger', () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    expect(wrapper.find('a').exists()).toBe(true)
  })

  it('draws the trigger with the lucide calendar-days glyph', () => {
    const wrapper = mount(KnowledgeReviewScheduler, {
      props: baseProps,
      global: {
        stubs: {
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'MIcon' }).props('name')).toBe('calendar-days')
  })

  it('initializes scheduleValue with safe defaults', () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    expect(wrapper.vm.scheduleValue).toMatchObject({
      parentId: 5,
      gracePeriod: 1,
      emails: [],
      recipientKeywords: [],
      technicianIds: [],
      technicianGroupIds: [],
      requesterIds: [],
      requesterGroupIds: [],
    })
  })

  it('triggerSchedule emits "trigger" and opens the drawer 400ms later', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.triggerSchedule()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('triggerSchedule fetches the existing schedule after the delay', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.triggerSchedule()
    vi.advanceTimersByTime(400)
    await Promise.resolve()
    expect(getKbReviewScheduleApi).toHaveBeenCalledWith(5)
  })

  it('cancelAction closes the drawer', () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('cancelEditing exits edit mode and restores untouched data', () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.unTouchedData = { gracePeriod: 7 }
    wrapper.vm.scheduleValue = { gracePeriod: 99 }
    wrapper.vm.editing = true
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.editing).toBe(false)
    expect(wrapper.vm.scheduleValue.gracePeriod).toBe(7)
  })

  it('handleSchedule calls create when scheduleValue has no id', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.scheduleValue = { gracePeriod: 1, emails: [] }
    wrapper.vm.handleSchedule()
    await Promise.resolve()
    await Promise.resolve()
    expect(createKbReviewScheduleApi).toHaveBeenCalled()
    expect(updateKbReviewScheduleApi).not.toHaveBeenCalled()
  })

  it('handleSchedule calls update when scheduleValue has an id', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.scheduleValue = { id: 7, gracePeriod: 1 }
    wrapper.vm.handleSchedule()
    await Promise.resolve()
    await Promise.resolve()
    expect(updateKbReviewScheduleApi).toHaveBeenCalled()
    expect(createKbReviewScheduleApi).not.toHaveBeenCalled()
  })

  it('deleteSchedule calls the delete API with the parentId', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.scheduleValue = { parentId: 5, id: 1 }
    wrapper.vm.deleteSchedule()
    await Promise.resolve()
    expect(deleteKbReviewScheduleApi).toHaveBeenCalledWith(5)
  })

  it('exposes the two frequency options', () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    const keys = wrapper.vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toEqual(['once', 'monthly'])
  })

  it('exposes two recipient keyword options', () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    expect(wrapper.vm.recipientKeywordsOptions).toHaveLength(2)
  })

  it('emits "refresh" after a successful create', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    wrapper.vm.scheduleValue = { gracePeriod: 1 }
    await wrapper.vm.handleSchedule()
    await Promise.resolve()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('emits "refresh" after a successful delete', async () => {
    const wrapper = mount(KnowledgeReviewScheduler, { props: baseProps })
    await wrapper.vm.deleteSchedule()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })
})
