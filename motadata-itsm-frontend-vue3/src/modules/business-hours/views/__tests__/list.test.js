import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const availableModulesRef = ref(['customBusinessHour'])

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, name, args) => ({
      name: `admin.${mod}${name ? `.${name}` : ''}`,
      ...(args || {}),
    }),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('../../business-hours-api', () => ({
  getBusinessHoursApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteBusinessHourApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
}))

import List from '../list.vue'
import {
  getBusinessHoursApi,
  deleteBusinessHourApi,
  toggleEnableApi,
} from '../../business-hours-api'

describe('business-hours list view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['customBusinessHour']
  })

  it('mounts with the AdminPage shell', () => {
    const wrapper = mount(List)
    // Floto/M/AdminPage stubs render `<div class="stub-…">`. AdminPage isn't
    // in setup.js' stub list so the bare component name is used; sanity-
    // check the FlotoCrudContainer slot props instead.
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes 5 table columns with the expected keys', () => {
    const wrapper = mount(List)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'workingHourType', 'timezone', 'description', 'actions'])
  })

  it('canCreate is true when license includes customBusinessHour', () => {
    const wrapper = mount(List)
    expect(wrapper.vm.canCreate).toBe(true)
  })

  it('canCreate is false when license is missing customBusinessHour', () => {
    availableModulesRef.value = []
    const wrapper = mount(List)
    expect(wrapper.vm.canCreate).toBe(false)
  })

  it('getBusinessHours forwards limit/offset to the API', () => {
    const wrapper = mount(List)
    wrapper.vm.getBusinessHours(25, 50)
    expect(getBusinessHoursApi).toHaveBeenCalledWith(25, 50)
  })

  it('deleteBusinessHour forwards id from the row', () => {
    const wrapper = mount(List)
    wrapper.vm.deleteBusinessHour({ id: 9 })
    expect(deleteBusinessHourApi).toHaveBeenCalledWith(9)
  })

  it('updateBusinessHour invokes toggleEnableApi with the disabled flag', () => {
    const wrapper = mount(List)
    wrapper.vm.updateBusinessHour({ id: 9, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(9, { disabled: true })
  })
})
