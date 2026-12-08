import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetchStatus: vi.fn(), fetchRequestStatus: vi.fn() }),
}))

const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({ allowTechnicianToCreateRequestOnBehalfOfGuest: true })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({})

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))

import RequestPrefrencesForm from '../request-preferences-form.vue'

function mount() {
  return shallowMount(RequestPrefrencesForm, {
    props: { type: 'request_preference' },
  })
}

describe('RequestPrefrencesForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('handleSubmit calls updateTenantPrefrencesApi', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(expect.any(Object), 'request_preference')
  })
})
