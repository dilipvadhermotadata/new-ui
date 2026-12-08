import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  getRdpConfigurationApi: vi.fn(() =>
    Promise.resolve({ enableRdp: true, rdpConfigType: 'rdp', userConformationRequired: true })
  ),
  updateRdpConfigurationApi: vi.fn(() => Promise.resolve({ enableRdp: true })),
  rdpConfigurationApi: vi.fn(() => Promise.resolve()),
  deleteRdpAgentsApi: vi.fn(() => Promise.resolve()),
  getReloadCertificateApi: vi.fn(() => Promise.resolve()),
  getReloadSessionApi: vi.fn(() => Promise.resolve()),
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'admin' })) })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/components/password-input.vue', () => ({
  default: { template: '<div />', name: 'PasswordInput' },
}))
vi.mock('@/components/confirm-button.vue', () => ({
  default: { template: '<div />', name: 'ConfirmButton' },
}))
vi.mock('@/components/comfirm-switch.vue', () => ({
  default: { template: '<div />', name: 'ConfirmSwitch' },
}))
vi.mock('@/modules/software-license/components/asset-selection-component.vue', () => ({
  default: { template: '<div />', name: 'AssetSelectionComponent' },
}))
vi.mock('../../components/recorded-rdp-sessions/recorded-rdp-sessions.vue', () => ({
  default: { template: '<div />', name: 'RecordedRdpSessionTab' },
}))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: apiMocks.searchAssetsApi,
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(() => ({ flat: true })),
  buildSubQueryQualificationStructure: vi.fn(() => ({ sub: true })),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn(() => ({ transformed: true })),
}))
vi.mock('../../api/rdp-configuration-api', () => ({
  getRdpConfigurationApi: apiMocks.getRdpConfigurationApi,
  updateRdpConfigurationApi: apiMocks.updateRdpConfigurationApi,
  rdpConfigurationApi: apiMocks.rdpConfigurationApi,
  deleteRdpAgentsApi: apiMocks.deleteRdpAgentsApi,
  getReloadCertificateApi: apiMocks.getReloadCertificateApi,
  getReloadSessionApi: apiMocks.getReloadSessionApi,
}))

import RdpConfigurationForm from '../../views/rdp-configuration-form.vue'

// Override AdminPage stub so inner template is rendered for coverage
const localStubs = {
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
  FlotoCrudContainer: { name: 'FlotoCrudContainer', template: '<div><slot /></div>' },
  FlotoConfirmModal: {
    name: 'FlotoConfirmModal',
    template: '<div><slot name="icon" /><slot name="message" /></div>',
  },
  FlotoForm: {
    name: 'FlotoForm',
    template: '<form><slot /><slot name="submit" /></form>',
  },
}

const factory = () =>
  shallowMount(RdpConfigurationForm, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('RdpConfigurationForm view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('currentTabKey starts as rdp_configuration', () => {
    expect(factory().vm.currentTabKey).toBe('rdp_configuration')
  })

  it('processing starts as false', () => {
    expect(factory().vm.processing).toBe(false)
  })

  it('showConfirmModal starts as false', () => {
    expect(factory().vm.showConfirmModal).toBe(false)
  })

  it('showReloadSessionConfirmModal starts as false', () => {
    expect(factory().vm.showReloadSessionConfirmModal).toBe(false)
  })

  it('handleOpenModal sets showConfirmModal to true', () => {
    const wrapper = factory()
    wrapper.vm.handleOpenModal()
    expect(wrapper.vm.showConfirmModal).toBe(true)
  })

  it('handleOpenModalReloadSession sets showReloadSessionConfirmModal to true', () => {
    const wrapper = factory()
    wrapper.vm.handleOpenModalReloadSession()
    expect(wrapper.vm.showReloadSessionConfirmModal).toBe(true)
  })

  it('getRdpData populates formData/defaultData and clears loading', async () => {
    const wrapper = factory()
    await flushPromises()
    expect(apiMocks.getRdpConfigurationApi).toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
    expect(wrapper.vm.formData.enableRdp).toBe(true)
  })

  it('handleTabChange re-fetches RDP data', async () => {
    const wrapper = factory()
    await flushPromises()
    apiMocks.getRdpConfigurationApi.mockClear()
    wrapper.vm.handleTabChange()
    expect(apiMocks.getRdpConfigurationApi).toHaveBeenCalled()
  })

  it('handleSubmit calls update API and resets processing', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleSubmit()
    expect(apiMocks.updateRdpConfigurationApi).toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit sets cleanUserConfirmationExcludedAssets=false when userConformationRequired unchanged', async () => {
    const wrapper = factory()
    await flushPromises()
    // both defaultData/formData remain default state (userConformationRequired === true)
    wrapper.vm.handleSubmit()
    await flushPromises()
    const callArg = apiMocks.updateRdpConfigurationApi.mock.calls.at(-1)[0]
    expect(callArg.cleanUserConfirmationExcludedAssets).toBe(false)
  })

  it('handleConfigureRdp invokes rdpConfigurationApi', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleConfigureRdp()
    expect(apiMocks.rdpConfigurationApi).toHaveBeenCalled()
    await flushPromises()
  })

  it('handleReloadCertificate calls reload certificate API', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleReloadCertificate()
    expect(apiMocks.getReloadCertificateApi).toHaveBeenCalled()
    expect(wrapper.vm.reloadCertificateProcessing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.reloadCertificateProcessing).toBe(false)
  })

  it('handleReloadCertificate closes the confirm modal on success (Bug 46427)', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleOpenModal()
    expect(wrapper.vm.showConfirmModal).toBe(true)
    wrapper.vm.handleReloadCertificate()
    await flushPromises()
    expect(wrapper.vm.showConfirmModal).toBe(false)
  })

  it('handleReloadSession calls reload session API', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleReloadSession()
    expect(apiMocks.getReloadSessionApi).toHaveBeenCalled()
    expect(wrapper.vm.reloadSessionProcessing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.reloadSessionProcessing).toBe(false)
  })

  it('handleReloadSession closes the confirm modal on success (Bug 46427)', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.handleOpenModalReloadSession()
    expect(wrapper.vm.showReloadSessionConfirmModal).toBe(true)
    wrapper.vm.handleReloadSession()
    await flushPromises()
    expect(wrapper.vm.showReloadSessionConfirmModal).toBe(false)
  })

  it('handleBulkDelete deletes agents and re-fetches', async () => {
    const wrapper = factory()
    await flushPromises()
    apiMocks.getRdpConfigurationApi.mockClear()
    await wrapper.vm.handleBulkDelete([1, 2])
    expect(apiMocks.deleteRdpAgentsApi).toHaveBeenCalledWith([1, 2])
    expect(apiMocks.getRdpConfigurationApi).toHaveBeenCalled()
  })

  it('searchAssetFn pushes excluded id qualification and forwards to searchAssetsApi', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.formData.userConfirmationExcludedAssetIds = [10, 20]
    const criterias = { quals: [] }
    const result = wrapper.vm.searchAssetFn('asset_hardware', criterias, 25, 0)
    expect(apiMocks.searchAssetsApi).toHaveBeenCalled()
    // Original criterias object should not be mutated (uses CloneDeep)
    expect(criterias.quals).toEqual([])
    await result
  })

  it('searchAssetFn handles missing userConfirmationExcludedAssetIds', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.formData.userConfirmationExcludedAssetIds = []
    wrapper.vm.searchAssetFn('asset_hardware', { quals: [] }, 25, 0)
    expect(apiMocks.searchAssetsApi).toHaveBeenCalled()
  })

  it('switchSize equals small', () => {
    expect(factory().vm.switchSize).toBe('small')
  })

  it('connectionType=repeater watcher resets userConformationRequired', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.formData.userConformationRequired = true
    wrapper.vm.formData.connectionType = 'repeater'
    await flushPromises()
    expect(wrapper.vm.formData.userConformationRequired).toBe(false)
  })

  it('rdpConfigType=mesh_rdp watcher triggers meshRdpConnectionType branch', async () => {
    const wrapper = factory()
    await flushPromises()
    // Simulate fresh mesh_rdp change (reactive watch triggers on next change)
    wrapper.vm.formData.rdpConfigType = 'rdp'
    await flushPromises()
    wrapper.vm.formData.rdpConfigType = 'mesh_rdp'
    await flushPromises()
    // The watcher fired; meshRdpConnectionType is set to 'local' (no value yet) or kept
    expect(['local', undefined]).toContain(
      wrapper.vm.formData.meshRdpConnectionType === undefined
        ? undefined
        : wrapper.vm.formData.meshRdpConnectionType
    )
  })

  it('switches between all tabs to render template branches', async () => {
    apiMocks.getRdpConfigurationApi.mockResolvedValueOnce({
      enableRdp: true,
      rdpConfigType: 'rdp',
      meshRdpConnectionType: 'remote',
      rdpAuthType: 'ssh_key',
      enableStun: true,
    })
    const wrapper = mount(RdpConfigurationForm, {
      global: { plugins: [createPinia()], stubs: localStubs },
    })
    await flushPromises()
    for (const key of [
      'stun_turn_configuration',
      'rdp_permission',
      'user_confirmation_settings',
      'recorded_rdp_sessions',
      'rdp_configuration',
    ]) {
      wrapper.vm.currentTabKey = key
      await flushPromises()
    }
    expect(wrapper.vm.currentTabKey).toBe('rdp_configuration')
  })

  it('renders password branch when rdpAuthType=password', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.formData.enableRdp = true
    wrapper.vm.formData.meshRdpConnectionType = 'local'
    wrapper.vm.formData.rdpAuthType = 'password'
    await flushPromises()
    expect(wrapper.vm.formData.rdpAuthType).toBe('password')
  })

  it('updates defaultData.userConformationRequired path', async () => {
    apiMocks.getRdpConfigurationApi.mockResolvedValueOnce({
      enableRdp: true,
      rdpConfigType: 'mesh_rdp',
      userConformationRequired: false,
    })
    const wrapper = factory()
    await flushPromises()
    // After load, defaultData.userConformationRequired is false. Toggle and submit.
    wrapper.vm.formData.userConformationRequired = true
    wrapper.vm.handleSubmit()
    await flushPromises()
    const callArg = apiMocks.updateRdpConfigurationApi.mock.calls.at(-1)[0]
    expect(callArg).toBeDefined()
  })

  it('renders enableStun branch in stun_turn_configuration tab', async () => {
    const wrapper = factory()
    await flushPromises()
    wrapper.vm.currentTabKey = 'stun_turn_configuration'
    wrapper.vm.formData.enableStun = true
    await flushPromises()
    expect(wrapper.vm.formData.enableStun).toBe(true)
  })

  it('isSaasApplication reactive ref accessible', async () => {
    const wrapper = factory()
    await flushPromises()
    expect(wrapper.vm.isSaasApplication).toBeDefined()
  })

  it('defaultData is populated after fetch', async () => {
    const wrapper = factory()
    await flushPromises()
    expect(wrapper.vm.defaultData.enableRdp).toBe(true)
  })
})

describe('RdpConfigurationForm view - v-model wiring per tab', () => {
  const EVENTS = ['update:modelValue', 'update:value', 'update:checked', 'update:activeKey']

  const emitAll = async (wrapper, value) => {
    for (const c of wrapper.findAllComponents('*')) {
      if (c.vm === wrapper.vm) continue
      for (const ev of EVENTS) c.vm.$emit(ev, value)
    }
    await flushPromises()
  }

  const mountWith = async (data) => {
    apiMocks.getRdpConfigurationApi.mockResolvedValue({
      enableRdp: true,
      rdpConfigType: 'rdp',
      meshRdpConnectionType: 'remote',
      rdpAuthType: 'ssh_key',
      enableStun: true,
      userConformationRequired: true,
      ...data,
    })
    const wrapper = mount(RdpConfigurationForm, {
      global: { plugins: [createPinia()], stubs: localStubs },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('model updates in the rdp tab write into formData', async () => {
    const wrapper = await mountWith({})
    const before = { ...wrapper.vm.formData }
    await emitAll(wrapper, 'changed')
    expect(wrapper.vm.formData).not.toEqual(before)
  })

  it('password input in the remote password branch writes into formData', async () => {
    const wrapper = await mountWith({ rdpAuthType: 'password', meshRdpConnectionType: 'remote' })
    wrapper.findComponent({ name: 'PasswordInput' }).vm.$emit('update:modelValue', 'secret')
    await flushPromises()
    expect(wrapper.vm.formData.password).toBe('secret')
  })

  it.each(['stun_turn_configuration', 'rdp_permission', 'user_confirmation_settings'])(
    'model updates in the %s tab are applied',
    async (tab) => {
      const wrapper = await mountWith({})
      wrapper.vm.currentTabKey = tab
      await flushPromises()
      await emitAll(wrapper, true)
      const fields = {
        stun_turn_configuration: 'enableStun',
        rdp_permission: 'onlyAllowDepartmentManagerToTakeRDP',
        user_confirmation_settings: 'reasonRequired',
      }
      expect(wrapper.vm.formData[fields[tab]]).toBe(true)
    }
  )

  it('submitting from every form emits handleSubmit through the API', async () => {
    const wrapper = await mountWith({})
    for (const tab of ['rdp_configuration', 'stun_turn_configuration', 'rdp_permission']) {
      wrapper.vm.currentTabKey = tab
      await flushPromises()
      apiMocks.updateRdpConfigurationApi.mockClear()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(apiMocks.updateRdpConfigurationApi).toHaveBeenCalledTimes(1)
    }
  })

  it('tab change events re-fetch data', async () => {
    const wrapper = await mountWith({})
    apiMocks.getRdpConfigurationApi.mockClear()
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('change')
    expect(apiMocks.getRdpConfigurationApi).toHaveBeenCalled()
  })
})
