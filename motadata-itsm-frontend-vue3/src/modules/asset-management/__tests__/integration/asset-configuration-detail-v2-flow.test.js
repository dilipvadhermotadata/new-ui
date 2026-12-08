/**
 * Test type: Integration
 * Covers: views/asset-configuration/detail.vue driving its real V2 shell, header,
 * meta row, sidebar, field table and action menu — the flows the legacy page offered.
 * Only the APIs, router and tab bodies are mocked.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: () => ({ href: '/x' }) }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
const getModuleRoute = vi.fn((module, name, args) => ({ name: `${module}.${name}`, ...args }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute, getRoute: vi.fn() }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))
const { getApi, updateApi, deleteApi } = vi.hoisted(() => ({
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteApi: vi.fn(),
}))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  getApi,
  updateApi,
  deleteApi,
}))
vi.mock('@/modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn(() => Promise.resolve({ items: [{ id: 3, name: 'Weekend' }] })),
}))
// Tab bodies are list components with their own tests; the shell wiring is what is tested.
const { tabStub } = vi.hoisted(() => ({
  tabStub: (name) => ({
    default: {
      name,
      props: ['resource', 'resourceId', 'moduleName', 'disabled'],
      template: '<div />',
    },
  }),
}))
vi.mock('@/modules/asset-management/components/asset-configuration/computer-tab.vue', () =>
  tabStub('AssetConfigurationComputerTab')
)
vi.mock('@/modules/asset-management/components/asset-configuration/usb-selection-tab.vue', () =>
  tabStub('AssetConfigurationUsbComponentTab')
)
vi.mock('@/modules/asset-management/components/asset-configuration/installation-tab.vue', () =>
  tabStub('AssetConfigurationInstallationTab')
)
vi.mock('@/components/audit/audit-container.vue', () => tabStub('AuditContainer'))

import AssetConfigurationDetailView from '@/modules/asset-management/views/asset-configuration/detail.vue'

const RECORD = {
  id: 1,
  name: 'AC-1',
  displayName: 'Block USB',
  type: 'asset_configuration',
  origin: 'manual',
  deploymentPolicyId: 3,
  installAfterTime: 10,
  expireTime: 20,
  assetConfiguration: 'usb',
  createdById: 4,
  createdAt: 5,
  updatedAt: 6,
  notifiedTechnicians: [7],
  enableRetryForFail: true,
  retryCount: 2,
}

const stubs = {
  FlotoContentLoader: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MDropdown: {
    template: '<div class="dropdown"><slot name="trigger" /><slot name="menu" /></div>',
  },
}

async function open(record = {}) {
  getApi.mockResolvedValue({ ...RECORD, ...record })
  const wrapper = mount(AssetConfigurationDetailView, {
    props: { resourceId: 1 },
    global: { stubs },
  })
  await flushPromises()
  return wrapper
}

// Rows are plain FieldRows (no pin): find the rendered row by label, then read
// that field's component and props from the panel's own field table.
const fieldRow = (w, label) => {
  const rendered = w.findAllComponents({ name: 'FieldRow' }).some((r) => r.props('label') === label)
  if (!rendered) return undefined
  const s = w.findComponent({ name: 'AssetConfigurationPanelProperties' }).vm.$.setupState
  const key = Object.values(s.unpinnedFieldKeysBySection)
    .flat()
    .find((k) => s.fieldLabel(k) === label)
  const values = {
    label,
    component: s.fieldComponent(key),
    componentProps: s.fieldProps(key),
  }
  return { props: (name) => values[name] }
}
const metaEntries = (w) => w.findComponent({ name: 'DetailMetaRow' }).props('entries')
const menuIds = (w) =>
  w
    .findComponent({ name: 'AssetConfigurationActionMenu' })
    .findAll('[id]')
    .map((n) => n.attributes('id'))
    .filter((id) => id.endsWith('-item'))

describe('Asset configuration detail V2 — layout parity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    updateApi.mockImplementation((data) => Promise.resolve(data))
    deleteApi.mockResolvedValue()
  })

  it('renders the legacy pill, title and back link in the shared header', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    const header = w.findComponent({ name: 'DetailHeaderV2' })
    expect(header.props()).toMatchObject({ pillText: 'AC-1', titleText: 'Block USB' })
    expect(w.findComponent({ name: 'FlotoBackButton' }).attributes('id')).toBe('back-btn')
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'asset-configuration')
  })

  it('shows the legacy primary row in the meta strip, closed by the configuration type tag', async () => {
    const w = await open({ remoteDeployStage: 'in_progress' })
    expect(metaEntries(w).map((e) => [e.key, e.value])).toEqual([
      ['remoteDeployStage', 'In Progress'],
      ['origin', 'manual'],
      ['deploymentPolicyId', 'Weekend'],
      ['installAfterTime', expect.any(String)],
      ['expireTime', expect.any(String)],
    ])
    expect(w.findComponent({ name: 'DetailMetaRow' }).props('tags')[0].key).toBe(
      'assetConfiguration'
    )
  })

  it('keeps the creator line above the tabs', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    expect(w.find('.dv2-desc-header').exists()).toBe(true)
    expect(w.find('.dv2-desc-time').text()).toBe('created_at_ago')
  })

  it('keeps the Endpoints, Configuration, Deployment and Audit tabs, starting on Endpoints', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    const shell = w.findComponent({ name: 'AssetConfigurationDetailV2' })
    expect(shell.props('allowedTabs').map((t) => [t.id, t.name])).toEqual([
      ['computers', 'endpoint'],
      ['configuration', 'configuration'],
      ['deployment', 'deployment'],
      ['activity', 'audit_trail'],
    ])
    expect(w.findComponent({ name: 'AssetConfigurationComputerTab' }).props('resourceId')).toBe(1)
  })

  it('opens the audit trail on the deployment audit module', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    w.findComponent({ name: 'AssetConfigurationDetailV2' }).vm.$emit(
      'update:activeTabKey',
      'activity'
    )
    await flushPromises()
    expect(w.findComponent({ name: 'AuditContainer' }).props('moduleName')).toBe(
      'asset_configuration_deployment'
    )
  })

  it('lists every legacy sidebar field in the properties panel', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    for (const label of [
      'notify_to',
      'retry_failed_configuration',
      'retry_count',
      'last_updated_date',
    ]) {
      expect(fieldRow(w, label)).toBeTruthy()
    }
    expect(fieldRow(w, 'retry_count').props('componentProps').text).toBe('2')
  })
})

describe('Asset configuration detail V2 — edits and actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    updateApi.mockImplementation((data) => Promise.resolve(data))
    deleteApi.mockResolvedValue()
  })

  it('saves a Notify To change through the record update, as the legacy sidebar did', async () => {
    const w = await open({ remoteDeployStage: 'ready_to_deploy' })
    fieldRow(w, 'notify_to').props('componentProps')['onUpdate:modelValue']([7, 8])
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      { id: 1, type: 'asset_configuration', notifiedTechnicians: [7, 8] },
      'asset_configuration'
    )
  })

  it('locks Notify To once the deployment is finished', async () => {
    const w = await open({ remoteDeployStage: 'completed' })
    expect(fieldRow(w, 'notify_to').props('componentProps').disabled).toBe(true)
  })

  it('offers Update Configuration and Cancel while ready to deploy', async () => {
    const w = await open({ remoteDeployStage: 'ready_to_deploy' })
    expect(menuIds(w)).toEqual(['update-configuration-item', 'cancel-asset-configuration-item'])
  })

  it('offers only Cancel in draft and in progress', async () => {
    expect(menuIds(await open({ remoteDeployStage: 'draft' }))).toEqual([
      'cancel-asset-configuration-item',
    ])
    expect(menuIds(await open({ remoteDeployStage: 'in_progress' }))).toEqual([
      'cancel-asset-configuration-item',
    ])
  })

  it.each(['cancelled', 'expired', 'completed'])('offers only Archive once %s', async (stage) => {
    expect(menuIds(await open({ remoteDeployStage: stage }))).toEqual(['archive-item'])
  })

  it('cancels through the confirmation into a cancelled stage', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    w.findComponent({ name: 'CancelAssetConfigration' })
      .findComponent({ name: 'FlotoConfirmModal' })
      .vm.$emit('confirm')
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      { id: 1, type: 'asset_configuration', remoteDeployStage: 'cancelled' },
      'asset_configuration'
    )
  })

  it('archives through the confirmation, deletes and tells the host', async () => {
    const w = await open({ remoteDeployStage: 'completed' })
    w.findComponent({ name: 'AssetConfigurationArchiveAction' })
      .findComponent({ name: 'FlotoConfirmModal' })
      .vm.$emit('confirm')
    await flushPromises()
    expect(deleteApi).toHaveBeenCalledWith(1, 'asset_configuration')
    expect(w.emitted('delete')).toHaveLength(1)
  })

  it('reloads the record after Update Configuration saves', async () => {
    const w = await open({ remoteDeployStage: 'ready_to_deploy' })
    getApi.mockClear()
    w.findComponent({ name: 'UpdateConfiguration' })
      .findComponent({ name: 'FlotoDrawerForm' })
      .vm.$emit('submit')
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, retryCount: 2 }),
      'asset_configuration'
    )
    expect(getApi).toHaveBeenCalledWith(1, 'asset_configuration')
  })

  it('hides the action menu on a disabled host', async () => {
    getApi.mockResolvedValue({ ...RECORD, remoteDeployStage: 'draft' })
    const w = mount(AssetConfigurationDetailView, {
      props: { resourceId: 1, disabled: true },
      global: { stubs },
    })
    await flushPromises()
    expect(w.find('#action-btn').exists()).toBe(false)
  })

  // Admin detail pages have no pin/unpin and no customised layout.
  it('offers no pin toggle and no layout footer in the sidebar', async () => {
    const w = await open({ remoteDeployStage: 'draft' })
    expect(w.findComponent({ name: 'FieldPinButton' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'PinnableFieldRow' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'PanelLayoutFooter' }).exists()).toBe(false)
  })
})
