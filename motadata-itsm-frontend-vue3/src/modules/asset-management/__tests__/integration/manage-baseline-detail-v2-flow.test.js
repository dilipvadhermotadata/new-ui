/**
 * Test type: Integration
 * Covers: manage-baseline-detail.vue driving its real V2 shell, header, meta row,
 * sidebar and field table against seeded stores — the flows the legacy page offered.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => `__t:${k}` }),
}))
const replace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace, resolve: () => ({ href: '/x' }) }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
const getModuleRoute = vi.fn((module, name, opts) => ({ name: `${module}.${name}`, ...opts }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute, getRoute: vi.fn() }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))
const getBaselineApi = vi.fn()
const updateManageBaselineApi = vi.fn((data) => Promise.resolve(data))
const runAutoAssignmentProcessApi = vi.fn(() => Promise.resolve())
vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getBaselineApi: (...a) => getBaselineApi(...a),
  updateManageBaselineApi: (...a) => updateManageBaselineApi(...a),
  runAutoAssignmentProcessApi: (...a) => runAutoAssignmentProcessApi(...a),
  getSupportedQualApi: () => Promise.resolve({ qualifications: [] }),
  searchExcludedAssetsForAutomationApi: () => Promise.resolve({ items: [], total: 0 }),
}))
// Tab bodies are shared components out of scope here; the shell's wiring is what is tested.
vi.mock('@/components/baseline-attribute-component/baseline-attribute-component.vue', () => ({
  default: { name: 'BaselineAttributeComponent', props: ['modelValue'], template: '<div />' },
}))

import { useAssetTypeStore } from '@/state/asset-type/helpers'
import ManageBaselineDetail from '@/modules/asset-management/components/manage-baseline/manage-baseline-detail.vue'

const FlotoContentLoader = { props: ['loading'], template: '<div><slot v-if="!loading" /></div>' }
// Header actions live in tooltip triggers; the global stub renders only the default slot.
const MTooltip = { template: '<div><slot name="trigger" /><slot /></div>' }
const FlotoConfirmModal = { template: '<div><slot name="message" /></div>' }
const stubs = { FlotoContentLoader, MTooltip, FlotoConfirmModal }

const BASELINE = {
  id: 7,
  name: 'BSL-7',
  displayName: 'Windows desktops',
  description: 'Line one\nLine two',
  assetTypeId: 3,
  status: 'draft',
  enableAutomation: false,
  publishedDate: 0,
  updatedAt: 200,
  createdAt: 100,
  createdById: 4,
  totalAssociatedAssetCount: 12,
  technicianIds: [5, 6],
  rules: [{ key: 'cpu', value: 'x' }],
  qualifications: { groups: [], operators: [] },
  execludeAssetIds: [],
}

async function open(overrides = {}, options = {}) {
  getBaselineApi.mockResolvedValue({ ...BASELINE, ...overrides })
  const wrapper = mount(ManageBaselineDetail, {
    props: { resourceId: 7, ...(options.props || {}) },
    slots: options.slots,
    global: { stubs },
  })
  await flushPromises()
  return wrapper
}

const header = (w) => w.findComponent({ name: 'BaselineDetailHeaderV2' })
const shell = (w) => w.findComponent({ name: 'BaselineDetailV2' })
const metaEntries = (w) => w.findComponent({ name: 'DetailMetaRow' }).props('entries')
// Rows are plain FieldRows (no pin): find the rendered row by label, then read
// that field's component and props from the panel's own field table.
const fieldRow = (w, label) => {
  const rendered = w.findAllComponents({ name: 'FieldRow' }).some((r) => r.props('label') === label)
  if (!rendered) return undefined
  const s = w.findComponent({ name: 'BaselinePanelProperties' }).vm.$.setupState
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

describe('Manage baseline detail V2', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    useAssetTypeStore().assetTypes = [{ id: 3, name: 'Computer', children: [] }]
    // jsdom has no element scrolling; the shell resets the column on tab change.
    Element.prototype.scrollTo = vi.fn()
  })

  it('loads the baseline and identifies it by name and display name', async () => {
    const w = await open()
    expect(getBaselineApi).toHaveBeenCalledWith(7)
    const shared = w.findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props()).toMatchObject({
      pillText: 'BSL-7',
      titleText: 'Windows desktops',
      routeName: 'asset-management',
      routeAction: 'baseline-view',
      moduleName: 'baseline',
    })
  })

  it('goes back to the baseline list, or to the host back link', async () => {
    const w = await open()
    expect(w.findComponent({ name: 'FlotoBackButton' }).attributes('to')).toBeDefined()
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'manage-baseline')
    const custom = await open({}, { props: { backLink: { name: 'elsewhere' } } })
    expect(custom.findComponent({ name: 'FlotoBackButton' }).vm.$attrs.to).toEqual({
      name: 'elsewhere',
    })
  })

  it('returns to the list when the baseline cannot be loaded', async () => {
    getBaselineApi.mockRejectedValue(new Error('gone'))
    const w = mount(ManageBaselineDetail, {
      props: { resourceId: 9 },
      global: { stubs },
    })
    await flushPromises()
    expect(replace).toHaveBeenCalledWith({ name: 'asset-management.manage-baseline' })
    expect(shell(w).exists()).toBe(false)
  })

  it('shows the legacy primary-row fields in the meta row', async () => {
    const w = await open()
    const byKey = Object.fromEntries(metaEntries(w).map((e) => [e.key, e]))
    expect(byKey.status).toMatchObject({ label: 'status', value: 'Draft' })
    expect(byKey.status.color).toBeTruthy()
    expect(byKey.assetTypeId.value).toBe('Computer')
    expect(byKey.publishedDate.value).toBe('---')
    expect(byKey.updatedAt.value).not.toBe('---')
    expect(byKey.totalAssociatedAssetCount.value).toBe('12')
  })

  it('lists every legacy field read-only in the sidebar, notify-to included', async () => {
    const w = await open()
    const technicians = fieldRow(w, 'notify_to')
    expect(technicians.props('component')).toBe('FlotoTechnicianPicker')
    expect(technicians.props('componentProps')).toMatchObject({
      modelValue: [5, 6],
      disabled: true,
      asTag: true,
      multiple: true,
    })
    expect(fieldRow(w, 'asset_type').props('componentProps')).toMatchObject({
      modelValue: 3,
      disabled: true,
    })
    for (const label of ['status', 'published_on', 'total_asset', 'created_by', 'updated_on']) {
      expect(fieldRow(w, label)).toBeTruthy()
    }
  })

  it('shows the description with its author like a ticket description', async () => {
    const w = await open()
    expect(w.find('.dv2-desc-header').text()).toContain('created_at_ago')
    expect(w.find('.dv2-desc-text').html()).toContain('Line one')
  })

  it('keeps the Attribute and Auto Assignment tabs, both read-only on the live record', async () => {
    const w = await open()
    expect(
      shell(w)
        .props('allowedTabs')
        .map((t) => t.id)
    ).toEqual(['baselineAttributeTab', 'baselineAutoAssignmentTab'])
    const attr = w.findComponent({ name: 'AttributeTableRow' })
    expect(attr.props()).toMatchObject({ disabled: true, resource: { id: 7 } })
    setup(w).activeTabKey = 'baselineAutoAssignmentTab'
    await flushPromises()
    const auto = w.findComponent({ name: 'BaselineAutoAssignmentTab' })
    expect(auto.props('disabled')).toBe(true)
    expect(auto.props('resource').id).toBe(7)
  })

  it('offers edit on a draft baseline and hides it once published', async () => {
    const draft = await open()
    expect(header(draft).findComponent({ name: 'FlotoLink' }).vm.$attrs.to).toEqual({
      name: 'asset-management.baseline-edit',
      params: { id: 7 },
    })
    const published = await open({ status: 'published' })
    expect(header(published).findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
  })

  it('publishes a draft only after the confirmation', async () => {
    const w = await open()
    expect(w.find('#run-auto-assignment-btn').exists()).toBe(false)
    await w.find('#publish-btn').trigger('click')
    await flushPromises()
    expect(updateManageBaselineApi).not.toHaveBeenCalled()
    const modal = w.findComponent({ name: 'ConfirmPublishBaselineModal' })
    expect(modal.text()).toContain('__t:you_want_to_publish_baseline')
    modal.vm.$emit('confirm', { ...BASELINE, status: 'published' })
    await flushPromises()
    expect(updateManageBaselineApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7, status: 'published' })
    )
    expect(setup(w).showConfirmPublishBasementModal).toBe(false)
    expect(w.find('#publish-btn').exists()).toBe(false)
  })

  it('drops the publish confirmation on cancel', async () => {
    const w = await open()
    await w.find('#publish-btn').trigger('click')
    w.findComponent({ name: 'ConfirmPublishBaselineModal' }).vm.$emit('hide')
    await flushPromises()
    expect(w.findComponent({ name: 'ConfirmPublishBaselineModal' }).exists()).toBe(false)
    expect(updateManageBaselineApi).not.toHaveBeenCalled()
  })

  it('runs auto-assignment only on a published baseline with automation on', async () => {
    const off = await open({ status: 'published', enableAutomation: false })
    expect(off.find('#run-auto-assignment-btn').exists()).toBe(false)
    const w = await open({ status: 'published', enableAutomation: true })
    expect(w.find('#publish-btn').exists()).toBe(false)
    await w.find('#run-auto-assignment-btn').trigger('click')
    expect(runAutoAssignmentProcessApi).toHaveBeenCalledWith(7)
  })

  it('refreshes the record and remounts the active tab with the fresh data', async () => {
    const w = await open()
    const before = shell(w).props('tabRenderKey')
    getBaselineApi.mockResolvedValue({ ...BASELINE, rules: [{ key: 'ram', value: 'y' }] })
    await w.find('[aria-label="refresh"]').trigger('click')
    await flushPromises()
    expect(getBaselineApi).toHaveBeenCalledTimes(2)
    expect(shell(w).props('tabRenderKey')).toBe(before + 1)
    expect(w.findComponent({ name: 'AttributeTableRow' }).props('resource').rules[0].key).toBe(
      'ram'
    )
    expect(setup(w).loading).toBe(false)
  })

  it('keeps the host action slots and lets a host default slot replace the tabs', async () => {
    const w = await open(
      {},
      {
        slots: {
          'action-before': '<span class="before" />',
          'action-after': '<span class="after" />',
          default: '<div class="host-tabs" />',
        },
      }
    )
    expect(w.find('.before').exists()).toBe(true)
    expect(w.find('.after').exists()).toBe(true)
    expect(w.find('.host-tabs').exists()).toBe(true)
    expect(w.find('.detail-v2-tab-bar').exists()).toBe(false)
  })

  it('has no prev/next for baselines and no guided tour', async () => {
    const w = await open()
    expect(w.find('.detail-v2-nav-group').exists()).toBe(false)
    expect(w.findComponent({ name: 'GuidedTour' }).exists()).toBe(false)
  })
})
