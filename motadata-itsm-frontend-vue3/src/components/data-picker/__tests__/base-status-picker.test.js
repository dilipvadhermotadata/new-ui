import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockRequestStatus = ref([
  { key: 1, id: 1, name: 'Open', systemName: 'open', default: true },
  { key: 2, id: 2, name: 'In Progress', systemName: 'in_progress' },
  { key: 3, id: 3, name: 'Closed', systemName: 'closed' },
])

const mockFetchStatus = vi.fn()

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: vi.fn(() => ({
    requestStatus: mockRequestStatus,
    taskStatus: ref([
      { key: 10, id: 10, name: 'Not Started', systemName: 'not started' },
      { key: 11, id: 11, name: 'In Progress', systemName: 'in_progress' },
      { key: 12, id: 12, name: 'Cancelled', systemName: 'cancelled' },
    ]),
    service_catalogStatus: ref([]),
  })),
  useStatusMethods: vi.fn(() => ({
    fetch: mockFetchStatus,
  })),
}))

vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
    TASK: 'task',
  },
}))

import BaseStatusPicker from '../_base-status-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'searchable', 'multiple', 'mandatory'],
  emits: ['update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(BaseStatusPicker, {
    ...opts,
    props: {
      moduleName: 'request',
      ...(opts.props || {}),
    },
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoStatusPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRequestStatus.value = [
      { key: 1, id: 1, name: 'Open', systemName: 'open', default: true },
      { key: 2, id: 2, name: 'In Progress', systemName: 'in_progress' },
      { key: 3, id: 3, name: 'Closed', systemName: 'closed' },
    ]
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

  it('passes searchable prop', () => {
    const wrapper = mountComponent({ props: { searchable: false } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(false)
  })

  it('passes multiple prop', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('passes mandatory prop', () => {
    const wrapper = mountComponent({ props: { mandatory: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('mandatory')).toBe(true)
  })

  it('emits update:modelValue on handleUpdate', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('transforms SERVICE_CATALOG to REQUEST for status lookup', () => {
    const wrapper = mountComponent({
      props: { moduleName: 'service_catalog' },
    })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    // Should use requestStatus since service_catalog maps to request
    expect(options.length).toBe(3)
  })

  it('filters excluded statuses', () => {
    const wrapper = mountComponent({
      props: { excludedStatus: ['closed'] },
    })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    const systemNames = options.map((o) => o.systemName)
    expect(systemNames).not.toContain('closed')
    expect(options.length).toBe(2)
  })

  it('sets default value when mandatory and no modelValue', () => {
    const wrapper = mountComponent({
      props: { mandatory: true },
    })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
    expect(wrapper.emitted('set-default-value')).toBeTruthy()
    expect(wrapper.emitted('set-default-value')[0]).toEqual([1])
  })

  it('passes modelValue to picker', () => {
    const wrapper = mountComponent({ props: { modelValue: 2 } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBe(2)
  })

  // TFS-44385 generalization: on a cold cross-module load the module's status
  // bucket may be empty, so a persisted id would render "---". The picker now
  // self-heals by fetching that module's statuses on demand.
  it('self-heals: fetches the module status when a value is set but the bucket is empty', () => {
    // 'change' has no bucket in the mocked store → options resolve empty
    mountComponent({ props: { moduleName: 'change', modelValue: 5 } })
    expect(mockFetchStatus).toHaveBeenCalledWith('change')
  })

  it('self-heals: does not fetch when the status bucket is already populated', () => {
    mountComponent({ props: { moduleName: 'request', modelValue: 2 } })
    expect(mockFetchStatus).not.toHaveBeenCalled()
  })

  it('self-heals: does not fetch when there is no value to resolve', () => {
    mountComponent({ props: { moduleName: 'change' } })
    expect(mockFetchStatus).not.toHaveBeenCalled()
  })
})
