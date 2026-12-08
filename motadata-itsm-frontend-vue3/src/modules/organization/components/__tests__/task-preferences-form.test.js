import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))

const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({ taskDueInDays: 7 })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({ taskDueInDays: 7 })

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))

import TaskPreferencesForm from '../task-preferences-form.vue'

function mount() {
  return shallowMount(TaskPreferencesForm, {
    props: { type: 'task_preference' },
  })
}

describe('TaskPreferencesForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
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
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(expect.any(Object), 'task_preference')
  })
})
