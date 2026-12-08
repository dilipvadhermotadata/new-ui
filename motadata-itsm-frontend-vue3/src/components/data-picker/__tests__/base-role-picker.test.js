import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGetRolesApi = vi.fn().mockResolvedValue({
  items: [
    { id: 1, name: 'Admin', roleType: 'super_admin', isDefault: true },
    { id: 2, name: 'Agent', roleType: 'agent' },
    { id: 3, name: 'Dashboard Viewer', roleType: 'viewer' },
    { id: 4, name: 'Report Viewer', roleType: 'viewer' },
  ],
})

vi.mock('@/modules/roles/roles-api', () => ({
  getRolesApi: (...args) => mockGetRolesApi(...args),
}))

import FlotoRolePicker from '../_base-role-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'searchable'],
  emits: ['update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoRolePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoRolePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGetRolesApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Admin', roleType: 'super_admin', isDefault: true },
        { id: 2, name: 'Agent', roleType: 'agent' },
        { id: 3, name: 'Dashboard Viewer', roleType: 'viewer' },
        { id: 4, name: 'Report Viewer', roleType: 'viewer' },
      ],
    })
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('calls getRolesApi on mount', () => {
    mountComponent()
    expect(mockGetRolesApi).toHaveBeenCalled()
  })

  it('uses provided roles prop instead of API when available', async () => {
    const customRoles = [{ id: 10, name: 'Custom', key: 10 }]
    mountComponent({ props: { roles: customRoles } })
    await flushPromises()
    expect(mockGetRolesApi).not.toHaveBeenCalled()
  })

  it('emits update:modelValue on handleUpdate', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('emits roleSelected on handleUpdate', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 2)
    expect(wrapper.emitted('roleSelected')).toBeTruthy()
    expect(wrapper.emitted('roleSelected')[0]).toEqual([2])
  })

  it('passes searchable prop', () => {
    const wrapper = mountComponent({ props: { searchable: false } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(false)
  })

  it('prepends unassigned option when keepUnassigned is true', async () => {
    const wrapper = mountComponent({ props: { keepUnassigned: true } })
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options[0].key).toBe(0)
    expect(options[0].text).toBe('default')
  })

  it('passes isRequester to API params', async () => {
    mountComponent({ props: { isRequester: true } })
    await flushPromises()
    expect(mockGetRolesApi).toHaveBeenCalledWith(null, 1000, 0, {
      fullobject: false,
      userType: 'requester',
    })
  })

  it('maps API items to options with key=id', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options.length).toBe(4)
    expect(options[0].key).toBe(1)
    expect(options[0].id).toBe(1)
    expect(options[1].key).toBe(2)
  })
})
