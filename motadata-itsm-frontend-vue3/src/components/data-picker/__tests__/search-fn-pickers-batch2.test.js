import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// === AssetGroupPicker ===
vi.mock('@/modules/asset-management/api/asset-group-api', () => ({
  getAssetGroupsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Group A' },
        { id: 2, name: 'Group B', archived: true },
      ],
    })
  ),
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesModuleName: vi.fn((m) => m),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset' },
}))

// === ComputerGroupPicker ===
vi.mock('@/modules/patch-management/patch-management-api', () => ({
  getComputerGroupsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'CG-1' },
        { id: 2, name: 'CG-2' },
      ],
    })
  ),
}))

// === ContractPicker ===
vi.mock('@/modules/contracts/contracts-api', () => ({
  getContractsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'C-001', displayName: 'Contract 1' },
        { id: 2, name: 'C-002', displayName: 'Contract 2' },
      ],
    })
  ),
}))

// === RemoteOfficePicker ===
vi.mock('@/modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Office A' },
        { id: 2, name: 'Office B' },
      ],
    })
  ),
}))

import AssetGroupPicker from '@components/data-picker/asset-group-picker.vue'
import ComputerGroupPicker from '@components/data-picker/computer-group-picker.vue'
import ContractPicker from '@components/data-picker/contract-picker.vue'
import RemoteOfficePicker from '@components/data-picker/remote-office-picker.vue'

import { getAssetGroupsApi } from '@/modules/asset-management/api/asset-group-api'
import { getComputerGroupsApi } from '@/modules/patch-management/patch-management-api'
import { getContractsApi } from '@/modules/contracts/contracts-api'
import { getRemoteOfficesApi } from '@/modules/patch-management/api/remote-office-api'

describe('AssetGroupPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(AssetGroupPicker).exists()).toBe(true)
  })

  it('transformAssetGroup adds unassigned option when keepUnassigned', () => {
    const wrapper = mount(AssetGroupPicker)
    const transform = wrapper.vm.$.setupState.transformAssetGroup
    const result = transform({ items: [{ id: 1, name: 'G1', archived: false }] })
    expect(result[0]).toMatchObject({ key: 0, text: 'unassigned' })
    expect(result[1]).toMatchObject({ key: 1 })
  })

  it('transformAssetGroup skips unassigned when keepUnassigned is false', () => {
    const wrapper = mount(AssetGroupPicker, { props: { keepUnassigned: false } })
    const transform = wrapper.vm.$.setupState.transformAssetGroup
    const result = transform({ items: [{ id: 1, name: 'G1', archived: false }] })
    expect(result[0]).toMatchObject({ key: 1 })
  })

  it('searchAssetGroups fetches by ids when modelValue set and not dirty', async () => {
    const wrapper = mount(AssetGroupPicker, { props: { modelValue: 5 } })
    const fn = wrapper.vm.$.setupState.searchAssetGroups
    await fn('', [])
    expect(getAssetGroupsApi).toHaveBeenCalledWith('asset', { ids: [5] }, 1, 0, { archived: true })
  })
})

describe('ComputerGroupPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ComputerGroupPicker).exists()).toBe(true)
  })

  it('transformComputerGroup maps items with key', () => {
    const wrapper = mount(ComputerGroupPicker)
    const transform = wrapper.vm.$.setupState.transformComputerGroup
    const result = transform({ items: [{ id: 5, name: 'CG' }] })
    expect(result[0]).toMatchObject({ key: 5 })
  })

  it('searchComputerGroup fetches by ids when modelValue and not dirty', async () => {
    const wrapper = mount(ComputerGroupPicker, { props: { modelValue: 3 } })
    const fn = wrapper.vm.$.setupState.searchComputerGroup
    await fn('', [])
    expect(getComputerGroupsApi).toHaveBeenCalledWith({ ids: [3] }, 1, 0, { archived: true })
  })

  it('has unassignedValue of 0', () => {
    expect(mount(ComputerGroupPicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})

describe('ContractPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ContractPicker).exists()).toBe(true)
  })

  it('transformOptions formats text as name: displayName', () => {
    const wrapper = mount(ContractPicker)
    const transform = wrapper.vm.$.setupState.transformOptions
    const result = transform({
      items: [{ id: 1, name: 'C-001', displayName: 'Contract 1', vendorId: 10 }],
    })
    expect(result[0]).toMatchObject({
      key: 1,
      text: 'C-001: Contract 1',
      vendorId: 10,
    })
  })

  it('searchItem fetches by ids when modelValue set and not dirty', async () => {
    const wrapper = mount(ContractPicker, { props: { modelValue: 7 } })
    const fn = wrapper.vm.$.setupState.searchItem
    await fn('', [])
    expect(getContractsApi).toHaveBeenCalledWith({ ids: [7] }, 1, 0, { archived: true })
  })

  it('has unassignedValue of 0', () => {
    expect(mount(ContractPicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})

describe('RemoteOfficePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(RemoteOfficePicker).exists()).toBe(true)
  })

  it('transformVendor maps items with name as text', () => {
    const wrapper = mount(RemoteOfficePicker)
    const transform = wrapper.vm.$.setupState.transformVendor
    const result = transform({ items: [{ id: 1, name: 'RO-1' }] })
    expect(result[0]).toMatchObject({ key: 1, text: 'RO-1' })
  })

  it('searchRemoteOffice fetches by ids when modelValue set', async () => {
    const wrapper = mount(RemoteOfficePicker, { props: { modelValue: 4 } })
    const fn = wrapper.vm.$.setupState.searchRemoteOffice
    await fn('', [])
    expect(getRemoteOfficesApi).toHaveBeenCalledWith({ ids: [4] }, 1, 0, { archived: true })
  })

  it('has unassignedValue of 0', () => {
    expect(mount(RemoteOfficePicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})
