import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => k }),
}))

const mockFetchMspConfigs = vi.fn().mockResolvedValue({})
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigMethods: () => ({ fetchMspConfigs: mockFetchMspConfigs }),
}))

const mockGetMspApi = vi.fn().mockResolvedValue({ enableMsp: false })
const mockUpdateMspApi = vi.fn().mockResolvedValue({})

vi.mock('@/state/msp-config/api', () => ({
  getMspApi: (...a) => mockGetMspApi(...a),
}))
vi.mock('../../msp-api', () => ({
  updateMspApi: (...a) => mockUpdateMspApi(...a),
}))
vi.mock('../../components/msp/companies-list.vue', () => ({
  default: { template: '<div />', name: 'CompaniesList' },
}))
vi.mock('../../components/msp/companies-custom-field.vue', () => ({
  default: { template: '<div />', name: 'CompaniesCustomField' },
}))

import MspView from '../msp.vue'

function mount() {
  return shallowMount(MspView)
}

describe('MSP view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getMspApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetMspApi).toHaveBeenCalled()
  })

  it('sets enableMsp from API response', async () => {
    mockGetMspApi.mockResolvedValueOnce({ enableMsp: true })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.enableMsp).toBe(true)
  })

  it('sets loading to false after API resolves', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handleChange updates enableMsp and calls updateMspApi', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.handleChange(true)
    expect(wrapper.vm.enableMsp).toBe(true)
    expect(mockUpdateMspApi).toHaveBeenCalledWith({ enableMsp: true })
  })

  it('handleChange calls fetchMspConfigs after update', async () => {
    mockUpdateMspApi.mockResolvedValueOnce({})
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.handleChange(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetchMspConfigs).toHaveBeenCalled()
  })

  it('starts with currentTabKey companies', () => {
    const wrapper = mount()
    expect(wrapper.vm.currentTabKey).toBe('companies')
  })
})
