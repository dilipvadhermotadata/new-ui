import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@constants', () => ({
  default: { ASSET: 'asset', PATCH: 'patch' },
}))
const { mockAvailableModules } = vi.hoisted(() => ({
  mockAvailableModules: { value: [] },
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockAvailableModules }),
}))

const mockGetAgentSettingApi = vi.fn().mockResolvedValue({ refreshCycle: 30, discoveryCycle: 120 })
const mockUpdateAgentSetting = vi.fn().mockResolvedValue({ refreshCycle: 60 })

vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: (...a) => mockGetAgentSettingApi(...a),
  updateAgentSetting: (...a) => mockUpdateAgentSetting(...a),
}))

import AgentPreferenceForm from '../agent-preference-form.vue'

function mount() {
  return shallowMount(AgentPreferenceForm)
}

describe('AgentPreferenceForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules.value = []
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getAgentSettingApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetAgentSettingApi).toHaveBeenCalled()
  })

  it('populates formData from API response', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.refreshCycle).toBe(30)
  })

  it('loading is false after data loaded', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('hasAssetModule is false when asset not in availableModules', () => {
    expect(mount().vm.hasAssetModule).toBe(false)
  })

  it('hasPatchModule is false when patch not in availableModules', () => {
    expect(mount().vm.hasPatchModule).toBe(false)
  })

  it('handleSubmit calls updateAgentSetting', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateAgentSetting).toHaveBeenCalled()
  })

  it('hasAssetModule is true when asset is in availableModules', () => {
    mockAvailableModules.value = ['asset']
    expect(mount().vm.hasAssetModule).toBe(true)
  })

  it('hasPatchModule is true when patch is in availableModules', () => {
    mockAvailableModules.value = ['patch']
    expect(mount().vm.hasPatchModule).toBe(true)
  })

  it('handleSubmit passes formData to updateAgentSetting', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.refreshCycle = 60
    wrapper.vm.handleSubmit()
    expect(mockUpdateAgentSetting).toHaveBeenCalledWith(
      expect.objectContaining({ refreshCycle: 60 })
    )
  })

  it('handleSubmit sets processing to true synchronously', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handleSubmit clears processing after API success', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit re-fetches agent settings after update', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    mockGetAgentSettingApi.mockClear()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetAgentSettingApi).toHaveBeenCalled()
  })

  it('processing is false initially', () => {
    const wrapper = mount()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('loading is true before API resolves', () => {
    const wrapper = mount()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('populates formData.discoveryCycle from API', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.discoveryCycle).toBe(120)
  })

  it('updates formData with API response on successful submit', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    mockUpdateAgentSetting.mockResolvedValueOnce({ refreshCycle: 90, newField: 'value' })
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.newField).toBe('value')
  })

  it('renders inline helper text under the always-visible refresh cycle field', () => {
    // refresh cycle row is ungated, so its description key always renders (Improvement 39355)
    expect(mount().html()).toContain('refresh_cycle_description')
  })

  // --- TFS-39355: Inline description texts ---

  describe('inline description texts (TFS-39355)', () => {
    // Always-visible descriptions (no module gate)
    it('renders allow_agent_to_download_patch_directly_from_internet_description', () => {
      const html = mount().html()
      expect(html).toContain('allow_agent_to_download_patch_directly_from_internet_description')
    })

    it('renders enable_downloaded_patch_replicating_in_file_server_description when switch is on', async () => {
      mockGetAgentSettingApi.mockResolvedValueOnce({
        refreshCycle: 30,
        allowAgentToDownloadFileFromInternet: true,
      })
      const wrapper = mount()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.html()).toContain('enable_downloaded_patch_replicating_in_file_server_description')
    })

    it('does not render enable_downloaded_patch_replicating_in_file_server_description when switch is off', async () => {
      mockGetAgentSettingApi.mockResolvedValueOnce({
        refreshCycle: 30,
        allowAgentToDownloadFileFromInternet: false,
      })
      const wrapper = mount()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.html()).not.toContain('enable_downloaded_patch_replicating_in_file_server_description')
    })

    // Asset-module-gated descriptions
    describe('when asset module is available', () => {
      beforeEach(() => {
        mockAvailableModules.value = ['asset']
      })

      it('renders discovery_cycle_description', () => {
        expect(mount().html()).toContain('discovery_cycle_description')
      })

      it('renders meter_data_cycle_description', () => {
        expect(mount().html()).toContain('meter_data_cycle_description')
      })

      it('renders meter_monitor_cycle_description', () => {
        expect(mount().html()).toContain('meter_monitor_cycle_description')
      })

      it('renders enable_usb_event_detection_description', () => {
        expect(mount().html()).toContain('enable_usb_event_detection_description')
      })
    })

    describe('when asset module is NOT available', () => {
      beforeEach(() => {
        mockAvailableModules.value = []
      })

      it('does not render discovery_cycle_description', () => {
        expect(mount().html()).not.toContain('discovery_cycle_description')
      })

      it('does not render meter_data_cycle_description', () => {
        expect(mount().html()).not.toContain('meter_data_cycle_description')
      })

      it('does not render meter_monitor_cycle_description', () => {
        expect(mount().html()).not.toContain('meter_monitor_cycle_description')
      })

      it('does not render enable_usb_event_detection_description', () => {
        expect(mount().html()).not.toContain('enable_usb_event_detection_description')
      })
    })

    // Patch-module-gated descriptions
    describe('when patch module is available', () => {
      beforeEach(() => {
        mockAvailableModules.value = ['patch']
      })

      it('renders patch_cycle_description', () => {
        expect(mount().html()).toContain('patch_cycle_description')
      })

      it('renders redhat_repo_sync_cycle_description', () => {
        expect(mount().html()).toContain('redhat_repo_sync_cycle_description')
      })
    })

    describe('when patch module is NOT available', () => {
      beforeEach(() => {
        mockAvailableModules.value = []
      })

      it('does not render patch_cycle_description', () => {
        expect(mount().html()).not.toContain('patch_cycle_description')
      })

      it('does not render redhat_repo_sync_cycle_description', () => {
        expect(mount().html()).not.toContain('redhat_repo_sync_cycle_description')
      })
    })
  })
})
