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

const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({ minQuestionsInSurvey: 5, minAudienceSize: 10 })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({ minQuestionsInSurvey: 5 })

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))

import SurveyPrefrencesForm from '../survey-preferences-form.vue'

function mount(props = {}) {
  return shallowMount(SurveyPrefrencesForm, {
    props: { type: 'survey_preference', availableFields: ['minQuestionsInSurvey', 'minAudienceSize'], ...props },
  })
}

describe('SurveyPrefrencesForm component', () => {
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

  it('populates formData from API response', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.minQuestionsInSurvey).toBe(5)
  })

  it('loading is false after data loaded', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handleSubmit calls updateTenantPrefrencesApi', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(expect.any(Object), 'survey_preference')
  })
})
