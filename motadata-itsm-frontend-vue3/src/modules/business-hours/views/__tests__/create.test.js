import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const pushFn = vi.fn()
const replaceFn = vi.fn()
const availableModulesRef = ref(['customBusinessHour'])

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushFn, replace: replaceFn }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, name) => ({ name: `admin.${mod}${name ? `.${name}` : ''}` }),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('../../business-hours-api', () => ({
  createBusinessHourApi: vi.fn().mockResolvedValue({ id: 42 }),
  getBusinessHourApi: vi.fn(),
}))

vi.mock('../../components/business-hour-form.vue', () => ({
  default: {
    name: 'BusinessHourForm',
    props: ['processing', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="bh-form-stub" />',
  },
}))

import Create from '../create.vue'
import { createBusinessHourApi, getBusinessHourApi } from '../../business-hours-api'

describe('business-hours create view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['customBusinessHour']
    createBusinessHourApi.mockResolvedValue({ id: 42 })
    window.history.replaceState({}, '')
  })

  it('renders BusinessHourForm', () => {
    const wrapper = mount(Create)
    expect(wrapper.find('.bh-form-stub').exists()).toBe(true)
  })

  it('seeds defaultBusinessHour with workingHourType=all_time and empty arrays', () => {
    const wrapper = mount(Create)
    expect(wrapper.vm.defaultBusinessHour).toEqual({
      workingHourType: 'all_time',
      holidays: [],
      excludedTimes: [],
      weekDayTimes: [],
    })
  })

  it('does NOT redirect when license includes customBusinessHour', () => {
    mount(Create)
    expect(replaceFn).not.toHaveBeenCalled()
  })

  it('redirects to upgrade-plan when license is missing customBusinessHour', () => {
    availableModulesRef.value = []
    mount(Create)
    expect(replaceFn).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('handleSaveBusinessHour calls createBusinessHourApi and pushes back to the list', async () => {
    const wrapper = mount(Create)
    wrapper.vm.handleSaveBusinessHour({ name: 'IN' })
    await flushPromises()
    expect(createBusinessHourApi).toHaveBeenCalledWith({ name: 'IN' })
    expect(pushFn).toHaveBeenCalledWith({ name: 'admin.business-hours' })
  })

  it('handleSaveBusinessHour toggles processing flag (true → false)', async () => {
    const wrapper = mount(Create)
    wrapper.vm.handleSaveBusinessHour({ name: 'X' })
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('prefills from the source and strips child ids when cloning', async () => {
    window.history.replaceState({ cloningId: 7 }, '')
    getBusinessHourApi.mockResolvedValue({
      id: 7,
      name: 'India',
      workingHourType: 'custom',
      timezone: 'Asia/Kolkata',
      weekDayTimes: [{ id: 1, day: 'Monday', breakTimes: [{ id: 2, fromTime: '1:00 PM' }] }],
      excludedTimes: [{ id: 3, name: 'Second Saturday' }],
      holidays: [{ id: 4, name: 'Diwali' }],
    })

    const wrapper = mount(Create)
    await flushPromises()

    expect(getBusinessHourApi).toHaveBeenCalledWith(7)
    const dv = wrapper.vm.defaultBusinessHour
    expect(dv.id).toBeUndefined()
    expect(dv.name).toBe('copy_of_name')
    expect(dv.timezone).toBe('Asia/Kolkata')
    expect(dv.weekDayTimes).toEqual([{ day: 'Monday', breakTimes: [{ fromTime: '1:00 PM' }] }])
    expect(dv.excludedTimes).toEqual([{ name: 'Second Saturday' }])
    expect(dv.holidays).toEqual([{ name: 'Diwali' }])
  })

  it('does not fetch when not cloning', () => {
    mount(Create)
    expect(getBusinessHourApi).not.toHaveBeenCalled()
  })

  it('redirects to 404 when the clone source cannot be fetched', async () => {
    window.history.replaceState({ cloningId: 7 }, '')
    getBusinessHourApi.mockRejectedValue(new Error('gone'))

    mount(Create)
    await flushPromises()

    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('skips the clone fetch when license is missing', () => {
    window.history.replaceState({ cloningId: 7 }, '')
    availableModulesRef.value = []

    const wrapper = mount(Create)

    expect(getBusinessHourApi).not.toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })
})
