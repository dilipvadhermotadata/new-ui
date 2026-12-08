/**
 * Integration test: business-hours create flow
 *
 * Wires together views/create.vue + components/business-hour-form.vue + the
 * three v-model children (week-days-time, excluded-times, yearly-holidays)
 * with only the API layer mocked. Validates that a `submit` event from the
 * form triggers `createBusinessHourApi(formData)` followed by router push.
 */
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

vi.mock('@constants', () => ({
  default: { DAY_OF_YEAR: 'day_of_year' },
}))

vi.mock('@/components/import-csv/import-csv-container.vue', () => ({
  default: { name: 'ImportCsvContainer', template: '<div class="stub-ImportCsv" />' },
}))

vi.mock('../../business-hours-api', () => ({
  createBusinessHourApi: vi.fn().mockResolvedValue({ id: 99 }),
}))

import Create from '../../views/create.vue'
import { createBusinessHourApi } from '../../business-hours-api'

describe('business-hours create flow (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['customBusinessHour']
    createBusinessHourApi.mockResolvedValue({ id: 99 })
  })

  it('mounting Create transitively renders the real BusinessHourForm + sub-components', () => {
    const wrapper = mount(Create)
    // Real BusinessHourForm is rendered (FlotoForm stub from setup.js)
    expect(wrapper.find('.stub-FlotoForm').exists()).toBe(true)
  })

  it('a submit event from the real form invokes createBusinessHourApi with the formData', async () => {
    const wrapper = mount(Create)
    const form = wrapper.findComponent({ name: 'BusinessHourForm' })
    expect(form.exists()).toBe(true)

    const payload = {
      name: 'IN-Office',
      description: 'Indian office hours',
      timezone: 'Asia/Kolkata',
      workingHourType: 'all_time',
      weekDayTimes: [],
      excludedTimes: [],
      holidays: [],
    }
    form.vm.$emit('submit', payload)
    await flushPromises()
    expect(createBusinessHourApi).toHaveBeenCalledWith(payload)
    expect(pushFn).toHaveBeenCalledWith({ name: 'admin.business-hours' })
  })

  it('after submit the processing flag returns to false', async () => {
    const wrapper = mount(Create)
    const form = wrapper.findComponent({ name: 'BusinessHourForm' })
    form.vm.$emit('submit', { name: 'X' })
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('switching workingHourType to "custom" makes WeekDaysTime and ExcludedTimes appear inside the form', async () => {
    const wrapper = mount(Create)
    const form = wrapper.findComponent({ name: 'BusinessHourForm' })
    form.vm.formData.workingHourType = 'custom'
    await flushPromises()
    // Real children of BusinessHourForm — WeekDaysTime + ExcludedTimes are
    // genuine SFCs (not mocked) so we look them up by component name.
    expect(wrapper.findComponent({ name: 'WeekDaysTime' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ExcludedTimes' }).exists()).toBe(true)
  })
})
