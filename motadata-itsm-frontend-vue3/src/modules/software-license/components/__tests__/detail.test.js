/**
 * Test type: Component
 * Covers: components/detail.vue — load resource, set tabs, update flow
 *
 * NOTE: vi.mock paths must be specified relative to the SUT (detail.vue),
 * not relative to the test file. Vitest matches the literal import string.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: { id: 1 }, fullPath: '/software-license/1' })),
  useRouter: vi.fn(() => ({ replace: vi.fn(), back: vi.fn() })),
}))

vi.mock('../../software-license-api', () => ({
  getSoftwareLicenseApi: vi
    .fn()
    .mockResolvedValue({ id: 1, displayName: 'L1', licenceTypeId: 5, productId: 3 }),
  updateSoftwareLicenseApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteSoftwareLicenseApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypeApi: vi.fn().mockResolvedValue({ id: 5, systemName: 'Single Machine' }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({ fetchForm: vi.fn() })),
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn(() => 'mock-icon'),
}))

vi.mock('../detail/detail-v2.vue', () => ({
  default: { name: 'SoftwareLicenseDetailV2', template: '<div />' },
}))

vi.mock('../overview/license-overview.vue', () => ({
  default: { name: 'LicenseOverview', template: '<div />' },
}))

vi.mock('@/modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn().mockResolvedValue({ items: [{ id: 3, text: 'AutoCAD LT' }] }),
}))

vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta

vi.mock('../compliance-setting-btn.vue', () => ({
  default: { name: 'ComplianceSettingBtn', template: '<div />' },
}))

vi.mock('../allocated-asset-tab.vue', () => ({
  default: { name: 'AllocatedAssetTab', template: '<div />' },
}))

vi.mock('../allocated-user-tab.vue', () => ({
  default: { name: 'AllocatedUserTab', template: '<div />' },
}))

vi.mock('../license-installation-tab.vue', () => ({
  default: { name: 'LicenseInstallationTab', template: '<div />' },
}))

vi.mock('../attachment-tab.vue', () => ({
  default: { name: 'AttachmentTab', template: '<div />' },
}))

vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))

import SoftwareLicenseDetail from '../detail.vue'
import {
  getSoftwareLicenseApi,
  updateSoftwareLicenseApi,
  deleteSoftwareLicenseApi,
} from '../../software-license-api'
import { getSoftwareLicenseTypeApi } from '@/modules/asset-management/api/software-license-type-api'

describe('SoftwareLicenseDetail (detail.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(SoftwareLicenseDetail, {
      props: {
        moduleName: 'software_license',
        resourceId: 1,
        ...props,
      },
    })
  }

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const wrapper = createWrapper()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toBeUndefined()
  })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('loads software license on mount', async () => {
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    expect(getSoftwareLicenseApi).toHaveBeenCalledWith(1)
  })

  it('opens on the Overview tab and lists it first', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.activeTabKey).toBe('overview')
    expect(wrapper.vm.allowedTabs[0].id).toBe('overview')
  })

  // License Info is a card on the Overview and Notes a sidebar rail panel now.
  it('keeps license info and notes off the tab strip', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    const ids = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(ids).not.toContain('license_info')
    expect(ids).not.toContain('note')
    expect(ids).toEqual([
      'overview',
      'allocation',
      'license_installation',
      'attachment',
      'activity',
    ])
  })

  it('resolves the license type and the product name once for the shell', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.licenseType).toEqual({ id: 5, systemName: 'Single Machine' })
    expect(wrapper.vm.productName).toBe('AutoCAD LT')
  })

  it('re-resolves the license type when an update changes it, and keeps the user on a live tab', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.activeTabKey = 'license_installation'
    getSoftwareLicenseTypeApi.mockResolvedValueOnce({ id: 8, systemName: 'Volume Users' })
    updateSoftwareLicenseApi.mockResolvedValueOnce({ id: 1, licenceTypeId: 8 })
    getSoftwareLicenseApi.mockResolvedValueOnce({ id: 1, displayName: 'L1', licenceTypeId: 8 })
    await wrapper.vm.update({ licenceTypeId: 8 })
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.allowedTabs.map((t) => t.id)).toContain('user_allocation')
    expect(wrapper.vm.activeTabKey).toBe('overview')
  })

  it('update calls updateSoftwareLicenseApi when change is non-empty', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.update({ name: 'new' })
    expect(updateSoftwareLicenseApi).toHaveBeenCalled()
  })

  it('update with empty object refreshes via getSoftwareLicenseApi', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    getSoftwareLicenseApi.mockClear()
    await wrapper.vm.update({})
    expect(getSoftwareLicenseApi).toHaveBeenCalled()
  })

  it('handleArchiveSoftwareLicense calls delete then emits delete', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleArchiveSoftwareLicense()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(deleteSoftwareLicenseApi).toHaveBeenCalled()
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('setTabs builds the user-allocation tab when license type is Single User', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.licenseType = { systemName: 'Single User' }
    wrapper.vm.setTabs()
    const ids = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(ids).toContain('user_allocation')
    expect(ids).not.toContain('allocation')
  })

  it('setTabs includes license_installation when license type is not user-based', async () => {
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.licenseType = { systemName: 'Single Machine' }
    wrapper.vm.setTabs()
    const ids = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(ids).toContain('license_installation')
    expect(ids).toContain('allocation')
  })
})

describe('SoftwareLicenseDetail — split-view tab meta', () => {
  const createWrapper = () =>
    shallowMount(SoftwareLicenseDetail, {
      props: { moduleName: 'software_license', resourceId: 1 },
    })

  beforeEach(() => setActivePinia(createPinia()))

  it('publishes type, product and expiry once the lookups have landed', async () => {
    getSoftwareLicenseTypeApi.mockResolvedValueOnce({ id: 5, name: 'Single Machine' })
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    expect(panelMeta({ id: 1, expiryDate: 1700000000000 }).entries).toEqual([
      { key: 'type', prefix: expect.any(String), label: 'Single Machine' },
      { key: 'product', prefix: expect.any(String), label: 'AutoCAD LT' },
      { key: 'expiry', prefix: expect.any(String), label: 'dt:1700000000000' },
    ])
  })

  it('reads a licence with no expiry as never expiring', () => {
    createWrapper()
    const expiry = panelMeta({ id: 1 }).entries.find((e) => e.key === 'expiry')
    expect(expiry.label).toBeTruthy()
    expect(expiry.label).not.toMatch(/^dt:/)
  })
})
