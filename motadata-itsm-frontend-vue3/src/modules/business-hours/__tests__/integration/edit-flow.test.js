/**
 * Integration test: business-hours edit flow
 *
 * Wires together views/edit.vue + components/business-hour-form.vue with
 * only the API layer mocked. Validates that an existing record is loaded,
 * pre-populated into the form, and that a submit triggers
 * `updateBusinessHourApi(formData)` followed by router push.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const pushFn = vi.fn()
const replaceFn = vi.fn()
const availableModulesRef = ref(['customBusinessHour'])

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 7 } }),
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
  getBusinessHourApi: vi.fn(),
  updateBusinessHourApi: vi.fn().mockResolvedValue({ id: 7 }),
}))

import Edit from '../../views/edit.vue'
import { getBusinessHourApi, updateBusinessHourApi } from '../../business-hours-api'

const fakeRecord = {
  id: 7,
  name: 'IN',
  description: 'd',
  timezone: 'Asia/Kolkata',
  workingHourType: 'custom',
  weekDayTimes: [{ day: 'Monday', enabled: true, fromTime: '09:00', toTime: '18:00' }],
  excludedTimes: [],
  holidays: [],
  canEdit: true,
}

describe('business-hours edit flow (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['customBusinessHour']
    getBusinessHourApi.mockResolvedValue({ ...fakeRecord })
    updateBusinessHourApi.mockResolvedValue({ id: 7 })
  })

  it('loads the record on mount and seeds the real form with it', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    expect(getBusinessHourApi).toHaveBeenCalledWith(7)
    const form = wrapper.findComponent({ name: 'BusinessHourForm' })
    expect(form.exists()).toBe(true)
    expect(form.vm.formData).toMatchObject({
      id: 7,
      name: 'IN',
      workingHourType: 'custom',
    })
  })

  it('a submit event from the real form invokes updateBusinessHourApi and pushes back to the list', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    const form = wrapper.findComponent({ name: 'BusinessHourForm' })
    const updated = { ...fakeRecord, name: 'IN-renamed' }
    form.vm.$emit('submit', updated)
    await flushPromises()
    expect(updateBusinessHourApi).toHaveBeenCalledWith(updated)
    expect(pushFn).toHaveBeenCalledWith({ name: 'admin.business-hours' })
  })

  it('after submit the processing flag returns to false', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    const form = wrapper.findComponent({ name: 'BusinessHourForm' })
    form.vm.$emit('submit', { ...fakeRecord })
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('redirects to upgrade-plan when license is missing AND record canEdit', async () => {
    availableModulesRef.value = []
    mount(Edit)
    await flushPromises()
    expect(replaceFn).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when getBusinessHourApi rejects', async () => {
    getBusinessHourApi.mockRejectedValueOnce(new Error('not found'))
    mount(Edit)
    await flushPromises()
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })
})
