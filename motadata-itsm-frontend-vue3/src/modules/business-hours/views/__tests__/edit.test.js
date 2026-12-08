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

vi.mock('../../business-hours-api', () => ({
  getBusinessHourApi: vi.fn(),
  updateBusinessHourApi: vi.fn().mockResolvedValue({ id: 7 }),
}))

vi.mock('../../components/business-hour-form.vue', () => ({
  default: {
    name: 'BusinessHourForm',
    props: ['processing', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="bh-form-stub" />',
  },
}))

import Edit from '../edit.vue'
import { getBusinessHourApi, updateBusinessHourApi } from '../../business-hours-api'

const fakeRecord = {
  id: 7,
  name: 'IN',
  workingHourType: 'custom',
  weekDayTimes: [],
  holidays: [],
  canEdit: true,
}

describe('business-hours edit view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['customBusinessHour']
    getBusinessHourApi.mockResolvedValue({ ...fakeRecord })
    updateBusinessHourApi.mockResolvedValue({ id: 7 })
  })

  it('calls getBusinessHourApi with the route :id on setup', async () => {
    mount(Edit)
    await flushPromises()
    expect(getBusinessHourApi).toHaveBeenCalledWith(7)
  })

  it('populates defaultBusinessHour with the loaded record and clears loading', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
    expect(wrapper.vm.defaultBusinessHour).toMatchObject(fakeRecord)
  })

  it('redirects to upgrade-plan when license is missing AND record canEdit', async () => {
    availableModulesRef.value = []
    mount(Edit)
    await flushPromises()
    expect(replaceFn).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does NOT redirect when license is missing but record canEdit is false', async () => {
    availableModulesRef.value = []
    getBusinessHourApi.mockResolvedValueOnce({ ...fakeRecord, canEdit: false })
    const wrapper = mount(Edit)
    await flushPromises()
    expect(replaceFn).not.toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('redirects to 404 when getBusinessHourApi rejects', async () => {
    getBusinessHourApi.mockRejectedValueOnce(new Error('not found'))
    mount(Edit)
    await flushPromises()
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('handleSaveBusinessHour calls updateBusinessHourApi and pushes back to the list', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    wrapper.vm.handleSaveBusinessHour({ id: 7, name: 'IN-updated' })
    await flushPromises()
    expect(updateBusinessHourApi).toHaveBeenCalledWith({ id: 7, name: 'IN-updated' })
    expect(pushFn).toHaveBeenCalledWith({ name: 'admin.business-hours' })
  })

  it('handleSaveBusinessHour toggles processing flag (true → false)', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    wrapper.vm.handleSaveBusinessHour({})
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

})
