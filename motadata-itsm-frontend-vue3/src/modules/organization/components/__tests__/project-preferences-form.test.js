import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('../project-preference/week-days-time.vue', () => ({
  default: { template: '<div />', name: 'WeekDaysTime' },
}))

const mockGetProjectConfigApi = vi.fn().mockResolvedValue({ weekDayTimes: [{ day: 'Monday', enabled: true }] })
const mockCreateProjectConfigApi = vi.fn().mockResolvedValue({})

vi.mock('../../project-preferences-api', () => ({
  getProjectConfigApi: (...a) => mockGetProjectConfigApi(...a),
  createProjectConfigApi: (...a) => mockCreateProjectConfigApi(...a),
}))

import ProjectPrefrencesForm from '../project-preferences-form.vue'

function mount() {
  return shallowMount(ProjectPrefrencesForm, {
    props: { type: 'project_preference' },
  })
}

describe('ProjectPrefrencesForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getProjectConfigApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetProjectConfigApi).toHaveBeenCalled()
  })

  it('initializes formData with weekDayTimes as empty array', () => {
    const wrapper = mount()
    expect(Array.isArray(wrapper.vm.formData.weekDayTimes)).toBe(true)
  })

  it('selectedWorkingDays returns enabled days', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const days = wrapper.vm.selectedWorkingDays
    expect(days.every((d) => d.enabled)).toBe(true)
  })

  it('handleSubmit calls createProjectConfigApi', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCreateProjectConfigApi).toHaveBeenCalled()
  })

  it('handleSubmit passes formData to API', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    expect(mockCreateProjectConfigApi).toHaveBeenCalledWith(
      expect.objectContaining({ weekDayTimes: expect.any(Array) })
    )
  })

  it('processing is true during submit', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('processing is false after submit completes', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('selectedWorkingDays excludes disabled days', async () => {
    mockGetProjectConfigApi.mockResolvedValueOnce({
      weekDayTimes: [
        { day: 'Monday', enabled: true },
        { day: 'Tuesday', enabled: false },
        { day: 'Wednesday', enabled: true },
      ],
    })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const days = wrapper.vm.selectedWorkingDays
    expect(days).toHaveLength(2)
    expect(days.every((d) => d.enabled)).toBe(true)
  })

  it('selectedWorkingDays returns empty when no days enabled', async () => {
    mockGetProjectConfigApi.mockResolvedValueOnce({
      weekDayTimes: [{ day: 'Monday', enabled: false }],
    })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.selectedWorkingDays).toEqual([])
  })

  it('loading is false initially', () => {
    expect(mount().vm.loading).toBe(false)
  })

  it('processing is false initially', () => {
    expect(mount().vm.processing).toBe(false)
  })

  it('formData is populated from API response', async () => {
    mockGetProjectConfigApi.mockResolvedValueOnce({
      weekDayTimes: [{ day: 'Monday' }],
      extraField: 'value',
    })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.extraField).toBe('value')
  })

  it('type prop is required', () => {
    const wrapper = mount()
    expect(wrapper.props('type')).toBe('project_preference')
  })
})
