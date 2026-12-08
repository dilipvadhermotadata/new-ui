/**
 * Test type: Integration
 * Covers: os-deployment detail.vue driving its real V2 shell, header, meta row,
 * sidebar and field table — only the APIs, router and tab bodies are mocked.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const routerPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: vi.fn(), resolve: () => ({ href: '/x' }) }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
const getModuleRoute = vi.fn((mod, name, args) => ({ name: `${mod}.${name}`, ...args }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: (mod, name) => ({ name: `${mod}.${name}` }) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago:${v}` }))
const updateModulePreference = vi.fn(() => Promise.resolve())
vi.mock('@/state/preference/helpers', async () => {
  const { computed } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      pinnedFields: computed(() => () => undefined),
      detailSections: computed(() => () => undefined),
    }),
    usePreferenceMethods: () => ({ updateModulePreference }),
  }
})

const getDeploymentTaskApi = vi.fn()
const getImageApi = vi.fn()
const updateDeploymentTaskApi = vi.fn(() => Promise.resolve({}))
const deleteDeploymentTaskApi = vi.fn(() => Promise.resolve())
vi.mock('@/modules/os-deployment/os-deployment-api', () => ({
  getDeploymentTaskApi: (...a) => getDeploymentTaskApi(...a),
  getImageApi: (...a) => getImageApi(...a),
  updateDeploymentTaskApi: (...a) => updateDeploymentTaskApi(...a),
  deleteDeploymentTaskApi: (...a) => deleteDeploymentTaskApi(...a),
}))
// Tab bodies fetch their own lists; the shell's wiring to them is what is tested.
vi.mock('@/modules/os-deployment/components/installation-status-tab.vue', () => ({
  default: {
    name: 'InstallationStatusTab',
    props: ['resourceId'],
    template: '<div class="ist" />',
  },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: {
    name: 'AuditContainer',
    props: ['resourceId', 'moduleName'],
    template: '<div class="audit" />',
  },
}))

import Detail from '@/modules/os-deployment/components/detail.vue'

const FlotoContentLoader = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div><slot /></div>',
}
const MTooltip = { template: '<div><slot name="trigger" /><slot /></div>' }
const MTab = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div class="tabs"><slot /></div>',
}
const MTabPane = { name: 'MTabPane', template: '<div class="pane"><slot name="tab" /></div>' }
const MCollapsePanel = {
  name: 'MCollapsePanel',
  props: ['stableKey'],
  template: '<section :data-key="stableKey"><slot name="header" /><slot /></section>',
}
const FlotoDeleteBtn = {
  name: 'FlotoDeleteBtn',
  props: ['message'],
  emits: ['confirm'],
  template: '<div class="del"><slot name="trigger" /></div>',
}
const FlotoDrawerForm = {
  name: 'FlotoDrawerForm',
  props: ['open'],
  emits: ['submit', 'cancel'],
  template: '<div class="drawer"><slot /></div>',
}
const FlotoDatePicker = {
  name: 'FlotoDatePicker',
  props: ['modelValue', 'disabled', 'minDate'],
  template: '<div class="dp" />',
}
const FlotoUserDrawer = {
  name: 'FlotoUserDrawer',
  props: ['userId', 'disabled'],
  template: '<i class="user" />',
}

const DEPLOYMENT = {
  id: 1,
  name: 'ODT-1',
  displayName: 'Lab rollout',
  imageId: 9,
  deploymentType: 'passcode',
  passcode: 'ABC123',
  startTime: 10,
  expiryTime: 20,
  passcodeExpiryDate: 'Oct 30',
  passcodeExpiryRemaining: '2 days',
  isPasscodeExpired: false,
  createdById: 5,
  createdTime: 1,
  updatedTime: 2,
}

async function open(deployment = {}) {
  getDeploymentTaskApi.mockResolvedValue({ ...DEPLOYMENT, ...deployment })
  const wrapper = mount(Detail, {
    props: { resourceId: 1, moduleName: 'os_deployment' },
    global: {
      stubs: {
        FlotoContentLoader,
        MTooltip,
        MTab,
        MTabPane,
        MCollapsePanel,
        FlotoDeleteBtn,
        FlotoDrawerForm,
        FlotoDatePicker,
        FlotoUserDrawer,
      },
    },
  })
  await flushPromises()
  return wrapper
}

const header = (w) => w.findComponent({ name: 'DetailHeaderV2' })
const metaEntries = (w) => w.findComponent({ name: 'DetailMetaRow' }).props('entries')
// Rows are plain FieldRows (no pin): find the rendered row by label, then read
// that field's component and props from the panel's own field table.
const fieldRow = (w, label) => {
  const rendered = w.findAllComponents({ name: 'FieldRow' }).some((r) => r.props('label') === label)
  if (!rendered) return undefined
  const s = w.findComponent({ name: 'OsDeploymentPanelProperties' }).vm.$.setupState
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
const setup = (w) => w.vm.$.setupState

describe('OS deployment detail V2 — page flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getImageApi.mockResolvedValue({ id: 9, name: 'IMG-9', displayName: 'Windows 11' })
  })

  it('heads the page with the id pill, display name and copy link to this deployment', async () => {
    const w = await open()
    expect(header(w).props('pillText')).toBe('ODT-1')
    expect(header(w).props('titleText')).toBe('Lab rollout')
    expect(header(w).vm.$.setupState.resourceUrl).toContain('/x')
    expect(getModuleRoute).toHaveBeenCalledWith('os-deployment', 'deployment-detail', {
      params: { id: 1 },
    })
  })

  it('has no prev/next: the deployment list does not feed the page store', async () => {
    const w = await open()
    expect(header(w).vm.$.setupState.prevId).toBeUndefined()
    expect(header(w).vm.$.setupState.nextId).toBeUndefined()
  })

  it('carries the legacy primary row and creator line in the meta strip', async () => {
    const w = await open()
    const byKey = Object.fromEntries(metaEntries(w).map((e) => [e.key, e]))
    expect(byKey.imageId.value).toBe('IMG-9')
    expect(byKey.imageName.value).toBe('Windows 11')
    expect(byKey.deploymentType.value).toBe('passcode_based')
    expect(byKey.appliesTo.value).toBe('all_machines')
    expect(byKey.createdTime).toMatchObject({ value: 'dt:1', suffix: '(ago:1)' })
    expect(getImageApi).toHaveBeenCalledWith(9)
  })

  it('carries the legacy "Other Info" fields in the sidebar, read-only', async () => {
    const w = await open()
    expect(fieldRow(w, 'start_date').props('componentProps')).toEqual({ text: 'dt:10' })
    expect(fieldRow(w, 'passcode_expired_in').props('componentProps')).toMatchObject({
      expiryDate: 'Oct 30',
      remaining: '2 days',
    })
    expect(fieldRow(w, 'generated_passcode').props('componentProps')).toEqual({
      passcode: 'ABC123',
    })
    expect(fieldRow(w, 'created_time').props('componentProps').text).toBe('dt:1')
    expect(fieldRow(w, 'created_by').props('componentProps').userId).toBe(5)
    expect(fieldRow(w, 'last_updated_date').props('componentProps').text).toBe('dt:2')
  })

  it('hides the passcode once expired and for manual deployments', async () => {
    const expired = await open({ isPasscodeExpired: true })
    expect(fieldRow(expired, 'passcode_expired')).toBeTruthy()
    expect(fieldRow(expired, 'generated_passcode')).toBeUndefined()

    const manual = await open({ deploymentType: 'manual' })
    expect(fieldRow(manual, 'generated_passcode')).toBeUndefined()
    expect(fieldRow(manual, 'passcode_expired_in')).toBeUndefined()
  })

  // Admin detail pages have no pin/unpin and no customised layout.
  it('offers no pin toggle and no layout footer in the sidebar', async () => {
    const w = await open({})
    expect(w.findComponent({ name: 'FieldPinButton' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'PinnableFieldRow' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'PanelLayoutFooter' }).exists()).toBe(false)
  })

  it('opens on Installation Status and switches to the module audit trail', async () => {
    const w = await open()
    expect(w.findAll('.pane').map((p) => p.text())).toEqual(['installation_status', 'audit_trail'])
    expect(w.findComponent({ name: 'InstallationStatusTab' }).props('resourceId')).toBe(1)

    await w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'audit-trail')
    await flushPromises()
    const audit = w.findComponent({ name: 'AuditContainer' })
    expect(audit.props('resourceId')).toBe(1)
    expect(audit.props('moduleName')).toBe('os_deployment')
    expect(w.findComponent({ name: 'InstallationStatusTab' }).exists()).toBe(false)
  })

  it('goes back to the deployment list from the back button', async () => {
    const w = await open()
    expect(w.findComponent({ name: 'FlotoBackButton' }).attributes('to')).toBeDefined()
    expect(setup(w).backRoute).toEqual({ name: 'os-deployment.deployment-list' })
  })

  it('refreshes the deployment and its image from the header', async () => {
    const w = await open()
    await w.find('#refresh-btn').trigger('click')
    await flushPromises()
    expect(getDeploymentTaskApi).toHaveBeenCalledTimes(2)
    expect(getImageApi).toHaveBeenCalledTimes(2)
  })

  it('edits the window in the drawer, locking the start once running', async () => {
    const now = Date.now()
    const w = await open({ startTime: now - 1000, expiryTime: now + 100000 })
    await w.find('#edit-btn').trigger('click')
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    expect(w.findAllComponents({ name: 'FlotoDatePicker' })[0].props('disabled')).toBe(true)

    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateDeploymentTaskApi).toHaveBeenCalledWith({
      id: 1,
      startTime: now - 1000,
      expiryTime: now + 100000,
    })
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
    expect(getDeploymentTaskApi).toHaveBeenCalledTimes(2)
  })

  it('deletes after confirmation and returns to the list', async () => {
    const w = await open()
    const del = w.findComponent({ name: 'FlotoDeleteBtn' })
    expect(del.props('message')).toBe('confirm_delete_item')
    await del.vm.$emit('confirm')
    await flushPromises()
    expect(deleteDeploymentTaskApi).toHaveBeenCalledWith(1)
    expect(routerPush).toHaveBeenCalledWith({ name: 'os-deployment.deployment-list' })
  })
})
