import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypesApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Perpetual' },
      { id: 2, name: 'Subscription' },
    ],
  }),
}))

vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getManageBaselineApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, displayName: 'Baseline A' },
      { id: 2, displayName: 'Baseline B' },
    ],
  }),
}))

vi.mock('@/modules/packages/packages-api', () => ({
  packagesSearchByApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/state/leave-type/helpers', () => ({
  useLeaveTypeComputed: () => ({
    leaveTypeOptions: { value: [{ key: 'sick', text: 'Sick Leave', id: 1 }] },
    isLeaveTypeLoaded: { value: true },
  }),
  useLeaveTypeMethods: () => ({ fetchLeaveTypes: vi.fn() }),
}))

vi.mock('@/utils/value', () => ({
  getDropdownItemValue: (u) => u.id || u.key,
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/modules/organization/leave-management/leave-type-api', () => ({
  getLeaveTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import SoftwareLicenseTypePicker from '@components/data-picker/software-license-type-picker.vue'
import ManageBaselinePicker from '@components/data-picker/manage-baseline-picker.vue'
import PackagesPicker from '@components/data-picker/packages-picker.vue'
import LeaveTypePicker from '@components/data-picker/leave-type-picker.vue'

describe('SoftwareLicenseTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(SoftwareLicenseTypePicker).exists()).toBe(true)
  })

  it('fetches and maps items on mount', async () => {
    const w = mount(SoftwareLicenseTypePicker)
    await flushPromises()
    expect(w.vm.$.setupState.options[0]).toMatchObject({ key: 1 })
  })
})

describe('ManageBaselinePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ManageBaselinePicker).exists()).toBe(true)
  })

  it('fetches baselines with published status', async () => {
    const { getManageBaselineApi } =
      await import('@/modules/asset-management/api/manage-baseline-api')
    mount(ManageBaselinePicker)
    await flushPromises()
    expect(getManageBaselineApi).toHaveBeenCalledWith({ status: 'published' })
  })

  it('maps displayName to text', async () => {
    const w = mount(ManageBaselinePicker)
    await flushPromises()
    expect(w.vm.$.setupState.options[0]).toMatchObject({ text: 'Baseline A', key: 1 })
  })
})

describe('PackagesPicker', () => {
  it('renders without errors', () => {
    expect(mount(PackagesPicker).exists()).toBe(true)
  })

  it('transformProduct maps displayName to text', () => {
    const w = mount(PackagesPicker)
    const result = w.vm.$.setupState.transformProduct({
      items: [{ id: 1, displayName: 'Package A' }],
    })
    expect(result[0]).toMatchObject({ text: 'Package A', key: 1 })
  })
})

describe('LeaveTypePicker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders without errors', () => {
    expect(mount(LeaveTypePicker, { props: { modelValue: undefined } }).exists()).toBe(true)
  })

  it('computes options from store', () => {
    const w = mount(LeaveTypePicker, { props: { modelValue: undefined } })
    expect(w.vm.$.setupState.options).toHaveLength(1)
  })

  it('emits both events on handleChange', () => {
    const w = mount(LeaveTypePicker, { props: { modelValue: undefined } })
    w.vm.$.setupState.handleChange(1)
    expect(w.emitted('update:modelValue')[0][0]).toBe(1)
    expect(w.emitted('change')[0][0]).toBe(1)
  })
})
