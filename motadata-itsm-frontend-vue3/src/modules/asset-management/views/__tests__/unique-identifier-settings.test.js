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
  default: { ASSET: 'asset', CMDB: 'cmdb', PATCH: 'patch' },
}))

const availableModulesValue = { value: ['asset'] }
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesValue }),
}))

const mockFetchTenantPreferences = vi.fn()
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: mockFetchTenantPreferences }),
}))

const SAVED_PREFERENCES = {
  assetUniqueIdentifierSshPropKeys: ['hostName', 'macAddress'],
  assetUniqueIdentifierWmiPropKeys: ['computerUuid'],
  assetUniqueIdentifierSnmpPropKeys: ['ipAddress'],
  // Unrelated preference — must never be echoed back in the PATCH payload.
  assetBarcodePrefix: 'AST',
}
const mockGetTenantPrefrencesApi = vi.fn()
const mockUpdateTenantPrefrencesApi = vi.fn()
vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))

import UniqueIdentifierSettings from '../unique-identifier-settings.vue'

const flush = () => new Promise((r) => setTimeout(r, 0))

function mount() {
  return shallowMount(UniqueIdentifierSettings, {
    // The global AdminPage stub renders no slot, which would make every
    // markup assertion below vacuously pass.
    global: { stubs: { AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' } } },
  })
}

describe('UniqueIdentifierSettings view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    availableModulesValue.value = ['asset']
    mockGetTenantPrefrencesApi.mockResolvedValue({ ...SAVED_PREFERENCES })
    mockUpdateTenantPrefrencesApi.mockResolvedValue({ ...SAVED_PREFERENCES })
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('loads the saved identifier values from tenant preferences', async () => {
    const wrapper = mount()
    await flush()
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
    // Post-upgrade values configured under the old Asset/CMDB Preference page
    // are the same tenant-preference keys, so they surface here unchanged.
    expect(wrapper.vm.formData.assetUniqueIdentifierSshPropKeys).toEqual(['hostName', 'macAddress'])
    expect(wrapper.vm.formData.assetUniqueIdentifierWmiPropKeys).toEqual(['computerUuid'])
    expect(wrapper.vm.formData.assetUniqueIdentifierSnmpPropKeys).toEqual(['ipAddress'])
  })

  it('clears the loading skeleton even when the initial load fails', async () => {
    mockGetTenantPrefrencesApi.mockRejectedValue(new Error('network down'))
    const wrapper = mount()
    await flush()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('defaults every identifier list to an empty array when unset', async () => {
    mockGetTenantPrefrencesApi.mockResolvedValue({})
    const wrapper = mount()
    await flush()
    expect(wrapper.vm.formData.assetUniqueIdentifierSshPropKeys).toEqual([])
    expect(wrapper.vm.formData.assetUniqueIdentifierWmiPropKeys).toEqual([])
    expect(wrapper.vm.formData.assetUniqueIdentifierSnmpPropKeys).toEqual([])
  })

  // ── License-based visibility (Improvement 41675 acceptance criteria) ────────

  it('renders SSH and WMI rows for a patch-only tenant', async () => {
    availableModulesValue.value = ['patch']
    const wrapper = mount()
    await flush()
    const html = wrapper.html()
    expect(html).toContain('asset_unique_identifier_ssh')
    expect(html).toContain('asset_unique_identifier_wmi')
  })

  it('hides the SNMP row for a patch-only tenant', async () => {
    availableModulesValue.value = ['patch']
    const wrapper = mount()
    await flush()
    expect(wrapper.vm.hasAssetModule).toBe(false)
    expect(wrapper.html()).not.toContain('asset_unique_identifier_snmp')
  })

  it('shows the SNMP row when the asset license is active', async () => {
    const wrapper = mount()
    await flush()
    expect(wrapper.vm.canConfigureSnmp).toBe(true)
    expect(wrapper.html()).toContain('asset_unique_identifier_snmp')
  })

  // SNMP discovery feeds CI creation, so a CMDB-only tenant must keep the row —
  // this matches the pre-relocation behaviour of the Asset / CMDB Preference tab.
  it('shows the SNMP row for a cmdb-only tenant', async () => {
    availableModulesValue.value = ['cmdb']
    const wrapper = mount()
    await flush()
    expect(wrapper.vm.hasAssetModule).toBe(false)
    expect(wrapper.vm.canConfigureSnmp).toBe(true)
    expect(wrapper.html()).toContain('asset_unique_identifier_snmp')
  })

  // ── Option lists ───────────────────────────────────────────────────────────

  it('offers all six identifier prop keys for SSH and WMI', () => {
    const keys = mount().vm.propKeyOptions.map((o) => o.key)
    expect(keys).toEqual([
      'hostName',
      'serialNumber',
      'HardwarePropertyGroup.serialNumber',
      'computerUuid',
      'ipAddress',
      'macAddress',
    ])
  })

  it('excludes serialNumber and computerUuid from the SNMP options', async () => {
    const wrapper = mount()
    await flush()
    const keys = wrapper.vm.snmpPropKeyOptions.map((o) => o.key)
    expect(keys).not.toContain('serialNumber')
    expect(keys).not.toContain('computerUuid')
    expect(keys).toContain('HardwarePropertyGroup.serialNumber')
  })

  // A value saved before the SNMP restriction (or written via the API) must stay
  // selectable, otherwise it renders blank and cannot be cleared.
  it('keeps an unsupported SNMP key in the options when it is already saved', async () => {
    mockGetTenantPrefrencesApi.mockResolvedValue({
      ...SAVED_PREFERENCES,
      assetUniqueIdentifierSnmpPropKeys: ['ipAddress', 'computerUuid'],
    })
    const wrapper = mount()
    await flush()
    const keys = wrapper.vm.snmpPropKeyOptions.map((o) => o.key)
    expect(keys).toContain('computerUuid')
    // Still excluded, because it is not among the saved values.
    expect(keys).not.toContain('serialNumber')
  })

  // ── Submit ─────────────────────────────────────────────────────────────────

  it('patches only the identifier keys, never unrelated preferences', async () => {
    const wrapper = mount()
    await flush()
    wrapper.vm.handleSubmit()
    await flush()
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
      {
        assetUniqueIdentifierSshPropKeys: ['hostName', 'macAddress'],
        assetUniqueIdentifierWmiPropKeys: ['computerUuid'],
        assetUniqueIdentifierSnmpPropKeys: ['ipAddress'],
      },
      'unique_identifier_settings'
    )
    expect(mockUpdateTenantPrefrencesApi.mock.calls[0][0]).not.toHaveProperty('assetBarcodePrefix')
  })

  it('omits the SNMP key from the payload for a patch-only tenant', async () => {
    availableModulesValue.value = ['patch']
    const wrapper = mount()
    await flush()
    wrapper.vm.handleSubmit()
    await flush()
    expect(mockUpdateTenantPrefrencesApi.mock.calls[0][0]).not.toHaveProperty(
      'assetUniqueIdentifierSnmpPropKeys'
    )
  })

  // Guards the template/payload gate drifting apart: if the SNMP row renders,
  // its value must reach the server, otherwise the edit is silently discarded.
  it('includes the SNMP key in the payload for a cmdb-only tenant', async () => {
    availableModulesValue.value = ['cmdb']
    const wrapper = mount()
    await flush()
    wrapper.vm.handleSubmit()
    await flush()
    expect(mockUpdateTenantPrefrencesApi.mock.calls[0][0]).toHaveProperty(
      'assetUniqueIdentifierSnmpPropKeys',
      ['ipAddress']
    )
  })

  it('sends the SNMP key whenever the SNMP row is rendered, for every license mix', async () => {
    for (const modules of [['asset'], ['cmdb'], ['asset', 'cmdb'], ['patch'], ['patch', 'cmdb']]) {
      mockUpdateTenantPrefrencesApi.mockClear()
      availableModulesValue.value = modules
      const wrapper = mount()
      await flush()
      const rowRendered = wrapper.html().includes('asset_unique_identifier_snmp')
      wrapper.vm.handleSubmit()
      await flush()
      const sent = Object.prototype.hasOwnProperty.call(
        mockUpdateTenantPrefrencesApi.mock.calls[0][0],
        'assetUniqueIdentifierSnmpPropKeys'
      )
      expect(
        sent,
        `license mix ${JSON.stringify(modules)}: rendered=${rowRendered} sent=${sent}`
      ).toBe(rowRendered)
    }
  })

  it('refreshes the shared preference store after a successful update', async () => {
    const wrapper = mount()
    await flush()
    wrapper.vm.handleSubmit()
    await flush()
    expect(mockFetchTenantPreferences).toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })
})
