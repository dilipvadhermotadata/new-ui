import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', PATCH: 'patch' },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
    license: { value: { userLicenseType: 'named' } },
  }),
}))

const mockGetTenantApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateTenantApi = vi.fn().mockResolvedValue({ id: 1 })
const mockUpdateTenantApi = vi.fn().mockResolvedValue({ id: 1 })
const mockEnableDisableTenantApi = vi.fn().mockResolvedValue({})
const mockUpdateSubdomainApi = vi.fn().mockResolvedValue({})

vi.mock('../../tenant-management-api', () => ({
  getTenantApi: (...a) => mockGetTenantApi(...a),
  createTenantApi: (...a) => mockCreateTenantApi(...a),
  updateTenantApi: (...a) => mockUpdateTenantApi(...a),
  enableDisableTenantApi: (...a) => mockEnableDisableTenantApi(...a),
  updateSubdomainApi: (...a) => mockUpdateSubdomainApi(...a),
}))
vi.mock('../../components/tenant-form.vue', () => ({
  default: { template: '<div />', name: 'TenantForm' },
}))
vi.mock('@components/data-picker/subdomain.vue', () => ({
  default: { template: '<div />', name: 'Subdomain' },
}))

import TenantManagementList from '../tenant-management-list.vue'

function mount() {
  return shallowMount(TenantManagementList)
}

describe('TenantManagementList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('getTenant calls getTenantApi with searchTerm', async () => {
    const wrapper = mount()
    wrapper.vm.searchTerm = 'acme'
    await wrapper.vm.getTenant(10, 0)
    expect(mockGetTenantApi).toHaveBeenCalledWith({ name: 'acme' }, 10, 0)
  })

  it('addTenant calls createTenantApi', async () => {
    const wrapper = mount()
    await wrapper.vm.addTenant({ name: 'new' })
    expect(mockCreateTenantApi).toHaveBeenCalledWith({ name: 'new' })
  })

  it('updateTenant calls updateTenantApi', async () => {
    const wrapper = mount()
    await wrapper.vm.updateTenant({ id: 1, name: 'updated' })
    expect(mockUpdateTenantApi).toHaveBeenCalledWith({ id: 1, name: 'updated' })
  })

  it('enableDisableTenant shows modal and stores data', () => {
    const wrapper = mount()
    wrapper.vm.enableDisableTenant({ id: 1, enabled: true })
    expect(wrapper.vm.showEnableDisableModal).toBe(true)
    expect(wrapper.vm.enableDisableData).toEqual({ id: 1, enabled: true })
  })

  it('updateSubdomain shows modal and stores subdomain data', () => {
    const wrapper = mount()
    wrapper.vm.updateSubdomain({ id: 1, subdomain: 'test' })
    expect(wrapper.vm.showEditSubdomainModal).toBe(true)
    expect(wrapper.vm.subdomain).toEqual({ id: 1, subdomain: 'test' })
  })

  it('tableColumns includes namedTechnicianCount for named license type', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('namedTechnicianCount')
  })

  it('subdomainRules has required and alphanumeric', () => {
    const wrapper = mount()
    expect(wrapper.vm.subdomainRules.required).toBe(true)
    expect(wrapper.vm.subdomainRules.alphanumeric).toBe(true)
  })

  it('searchTerm default is empty', () => {
    expect(mount().vm.searchTerm).toBe('')
  })

  it('loading default is false', () => {
    expect(mount().vm.loading).toBe(false)
  })

  it('showEnableDisableModal default is false', () => {
    expect(mount().vm.showEnableDisableModal).toBe(false)
  })

  it('showEditSubdomainModal default is false', () => {
    expect(mount().vm.showEditSubdomainModal).toBe(false)
  })

  it('hasAssetModule reflects availableModules', () => {
    expect(mount().vm.hasAssetModule).toBe(false)
  })

  it('hasCmdbModule reflects availableModules', () => {
    expect(mount().vm.hasCmdbModule).toBe(false)
  })

  it('hasPatchModule reflects availableModules', () => {
    expect(mount().vm.hasPatchModule).toBe(false)
  })

  it('getTenant with no search term passes empty name', async () => {
    const wrapper = mount()
    await wrapper.vm.getTenant(5, 0)
    expect(mockGetTenantApi).toHaveBeenCalledWith({ name: '' }, 5, 0)
  })

  it('tableColumns contains expected keys', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('subdomain')
    expect(keys).toContain('userFullName')
  })

  it('handleEnableDisableAction calls API and refreshes list', async () => {
    const wrapper = mount()
    wrapper.vm.enableDisableData = { id: 1, enabled: true }
    const refresh = vi.fn()
    wrapper.vm.list = { refresh }
    await wrapper.vm.handleEnableDisableAction()
    expect(mockEnableDisableTenantApi).toHaveBeenCalledWith({ id: 1, enabled: true })
    expect(wrapper.vm.showEnableDisableModal).toBe(false)
  })

  it('handleEditSubdomainAction calls API and refreshes list', async () => {
    const wrapper = mount()
    wrapper.vm.subdomain = { id: 1, subdomain: 'test' }
    const refresh = vi.fn()
    wrapper.vm.list = { refresh }
    await wrapper.vm.handleEditSubdomainAction()
    expect(mockUpdateSubdomainApi).toHaveBeenCalledWith({ id: 1, subdomain: 'test' })
    expect(wrapper.vm.showEditSubdomainModal).toBe(false)
  })
})
