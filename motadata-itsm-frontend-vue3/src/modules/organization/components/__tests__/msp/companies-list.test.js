import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/company/helpers', () => ({
  useCompanyMethods: () => ({ fetchCompany: vi.fn() }),
}))
const { fetchCompanyForm } = vi.hoisted(() => ({ fetchCompanyForm: vi.fn() }))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchCompanyForm }),
}))

const mockGetCompaniesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateCompanyApi = vi.fn().mockResolvedValue({ id: 1, displayName: 'New Co' })
const mockUpdateCompanyApi = vi.fn().mockResolvedValue({ id: 1, displayName: 'Updated Co' })
const mockDeleteCompanyApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/organization/company-api', () => ({
  getCompaniesApi: (...a) => mockGetCompaniesApi(...a),
  createCompanyApi: (...a) => mockCreateCompanyApi(...a),
  updateCompanyApi: (...a) => mockUpdateCompanyApi(...a),
  deleteCompanyApi: (...a) => mockDeleteCompanyApi(...a),
}))
vi.mock('../../msp/company-form.vue', () => ({
  default: { template: '<div />', name: 'CompanyForm' },
}))

import CompaniesList from '../../msp/companies-list.vue'

function mount() {
  return shallowMount(CompaniesList)
}

describe('CompaniesList component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('tableColumns has 3 columns', () => {
    expect(mount().vm.tableColumns).toHaveLength(3)
  })

  it('tableColumns includes displayName, domains, actions', () => {
    const keys = mount().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('displayName')
    expect(keys).toContain('domains')
    expect(keys).toContain('actions')
  })

  it('getCompanies calls getCompaniesApi', async () => {
    const wrapper = mount()
    await wrapper.vm.getCompanies(10, 0)
    expect(mockGetCompaniesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('addCompany calls createCompanyApi', async () => {
    const wrapper = mount()
    await wrapper.vm.addCompany({ displayName: 'New Co' })
    expect(mockCreateCompanyApi).toHaveBeenCalledWith({ displayName: 'New Co' })
  })

  it('updateCompany calls updateCompanyApi', async () => {
    const wrapper = mount()
    await wrapper.vm.updateCompany({ id: 1, displayName: 'Updated Co' })
    expect(mockUpdateCompanyApi).toHaveBeenCalledWith({ id: 1, displayName: 'Updated Co' })
  })

  it('deleteCompany calls deleteCompanyApi with id', async () => {
    const wrapper = mount()
    await wrapper.vm.deleteCompany({ id: 5 })
    expect(mockDeleteCompanyApi).toHaveBeenCalledWith(5)
  })

  // Bug 43193: the Create Company form must be re-pulled on mount so custom fields
  // added on the sibling tab are picked up.
  it('fetches the company form on mount so new custom fields are picked up', () => {
    mount()
    expect(fetchCompanyForm).toHaveBeenCalledTimes(1)
    expect(fetchCompanyForm).toHaveBeenCalledWith()
  })

  // Each tab switch re-mounts this component (sibling v-if), so every entry to the
  // Companies tab must re-pull the form — not just the first one.
  it('re-fetches the company form on every mount', () => {
    mount()
    mount()
    expect(fetchCompanyForm).toHaveBeenCalledTimes(2)
  })
})
