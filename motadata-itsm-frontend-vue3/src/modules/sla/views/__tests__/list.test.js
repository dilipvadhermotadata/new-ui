import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const { mockGetModuleRoute } = vi.hoisted(() => ({
  mockGetModuleRoute: vi.fn((mod, route, opts) => ({
    name: `${mod}.${route || 'list'}`,
    ...opts,
  })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    SLA_POLICY: 'sla_policy',
  },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'customSLA'] },
  }),
}))
vi.mock('../../sla-api', () => ({
  getSlasApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteSlaApi: vi.fn(() => Promise.resolve()),
  toggleEnableApi: vi.fn(() => Promise.resolve({})),
  bulkUpdateSlaApi: vi.fn(() => Promise.resolve()),
  getSLASettingApi: vi.fn(() => Promise.resolve({ allowToEditDueBy: false })),
  updateSLASettingApi: vi.fn(() => Promise.resolve({ allowToEditDueBy: true })),
}))
vi.mock('../../helpers/utils', () => ({
  availableModules: ['request', 'problem', 'change', 'release'],
}))
vi.mock('../../components/sla-relation-drawer.vue', () => ({
  default: { template: '<div />', name: 'SLARelationDrwawer' },
}))
vi.mock('../../components/sla-settings-form.vue', () => ({
  default: { template: '<div />', name: 'SLASettingsForm' },
}))
vi.mock('@components/automation-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AutomationFilterPicker' },
}))
vi.mock('@modules/organization/components/admin-audit/admin-audit-drawer.vue', () => ({
  default: { template: '<div />', name: 'AdminAuditDrwawer' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import SlaListView from '../../views/list.vue'

// Mock window.history.state
Object.defineProperty(window, 'history', {
  value: { state: { moduleName: 'request' } },
  writable: true,
})

const slotInvokingStubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    template:
      '<div>' +
      '<slot name="add-controls" :refreshList="() => {}" :create="() => {}" />' +
      '<slot name="name" :item="{ id: 1, name: \'n\', moduleName: \'request\' }" :index="0" />' +
      // service-catalog-scoped SLA: carries parentId (the TFS-44027 case)
      '<slot name="name" :item="{ id: 2, name: \'sc\', moduleName: \'service_catalog\', parentId: 42 }" :index="1" />' +
      '<slot name="slaType" :item="{ slaType: \'uc\' }" />' +
      '<slot name="slaType" :item="{}" />' +
      '<slot name="operational-hours-type" :item="{ operational_hours_type: \'24x7\' }" />' +
      '<slot name="enabled" :item="{ enabled: true }" :update="() => {}" />' +
      '<slot name="response-time" :item="{ slaType: \'sla\', responseTime: 1, responseTimeUnit: \'h\' }" />' +
      '<slot name="response-time" :item="{ slaType: \'uc\' }" />' +
      '<slot name="resolution-time" :item="{ resolutionTime: 1, resolutionTimeUnit: \'h\' }" />' +
      '<slot name="olaEnabled" :item="{ olaEnabled: true, slaType: \'sla\' }" :update="() => {}" />' +
      '<slot name="olaEnabled" :item="{ slaType: \'uc\' }" :update="() => {}" />' +
      '<slot name="actions" :item="{ id: 1, canDelete: true, moduleName: \'request\' }" :remove="() => {}" />' +
      '<slot name="form-header" />' +
      '<slot name="form-items" :item="{}" />' +
      '<slot name="form-actions" :submit="() => {}" :cancel="() => {}" :processing="false" />' +
      '</div>',
  },
  FlotoLink: { template: '<a><slot /></a>' },
  FlotoDeleteBtn: { template: '<div />' },
  FlotoModuleTabs: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInput: { template: '<input><slot name="prefix" /></input>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<span />' },
  MSwitch: { template: '<div />' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
}

function mount(props = {}) {
  return shallowMount(SlaListView, {
    props: {
      ...props,
    },
    global: { stubs: slotInvokingStubs },
  })
}

describe('SlaListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('filterType starts as null', () => {
    const wrapper = mount()
    expect(wrapper.vm.filterType).toBeNull()
  })

  it('isDragging starts as false', () => {
    const wrapper = mount()
    expect(wrapper.vm.isDragging).toBe(false)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = mount()
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('currentModule defaults to request', () => {
    const wrapper = mount()
    expect(wrapper.vm.currentModule).toBe('request')
  })

  it('tableColumns includes name and slaType keys', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('slaType')
  })

  it('tableColumns includes response-time for request module', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('response-time')
  })

  it('tableColumns does not include response-time for non-request module', () => {
    const wrapper = mount()
    wrapper.vm.currentModule = 'problem'
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('response-time')
  })

  it('canCreate is true when customSLA in available modules', () => {
    const wrapper = mount()
    expect(wrapper.vm.canCreate).toBe(true)
  })

  it('canCreate is true when parentResourceId is provided', () => {
    const wrapper = mount({ parentResourceId: 5 })
    expect(wrapper.vm.canCreate).toBe(true)
  })

  it('getSLASettings sets currentSLASettings', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.vm.currentSLASettings).toEqual({ allowToEditDueBy: false })
  })

  it('getSlas calls getSlasApi with current filter params', async () => {
    const { getSlasApi } = await import('../../sla-api')
    const wrapper = mount()
    await wrapper.vm.getSlas(10, 0)
    expect(getSlasApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'request' }),
      10,
      0
    )
  })

  it('deleteSla calls deleteSlaApi with moduleName and id', async () => {
    const { deleteSlaApi } = await import('../../sla-api')
    const wrapper = mount()
    await wrapper.vm.deleteSla({ id: 1, moduleName: 'request' })
    expect(deleteSlaApi).toHaveBeenCalledWith('request', 1)
  })

  it('updateSla calls toggleEnableApi', async () => {
    const { toggleEnableApi } = await import('../../sla-api')
    const wrapper = mount()
    await wrapper.vm.updateSla({ id: 1, moduleName: 'request', disabled: false })
    expect(toggleEnableApi).toHaveBeenCalledWith('request', 1, { disabled: false })
  })

  it('bulkUpdateSla calls bulkUpdateSlaApi with currentModule', async () => {
    const { bulkUpdateSlaApi } = await import('../../sla-api')
    const wrapper = mount()
    await wrapper.vm.bulkUpdateSla([{ id: 1, order: 0 }])
    expect(bulkUpdateSlaApi).toHaveBeenCalledWith('request', [{ id: 1, order: 0 }])
  })

  it('handleFilteTypeChange updates filterType', () => {
    const wrapper = mount()
    const refreshListFn = vi.fn()
    wrapper.vm.handleFilteTypeChange('enabled', refreshListFn)
    expect(wrapper.vm.filterType).toBe('enabled')
    expect(refreshListFn).toHaveBeenCalled()
  })

  it('updateSLASettings calls updateSLASettingApi', async () => {
    const { updateSLASettingApi } = await import('../../sla-api')
    const wrapper = mount()
    await wrapper.vm.updateSLASettings({ allowToEditDueBy: true })
    expect(updateSLASettingApi).toHaveBeenCalledWith({ allowToEditDueBy: true })
  })

  // ── edit-link parent scoping (TFS-44027) ───────────────────
  // The edit path has no :parentId segment, so parentId MUST travel in the query —
  // vue-router 4 discards unknown params, which made views/main.vue fall through to
  // its admin.automation branch and 404 for Manage-Service-Catalog-only technicians.
  describe('edit link parent scoping', () => {
    const editCallFor = (id) =>
      mockGetModuleRoute.mock.calls.find(
        (call) => call[0] === 'sla' && call[1] === 'edit' && call[2]?.params?.id === id
      )

    it('scopes the edit link with query.parentId for a service-catalog SLA', () => {
      mount()
      const call = editCallFor(2)
      expect(call).toBeDefined()
      expect(call[2].query).toEqual({ parentId: 42 })
    })

    it('never puts parentId in params, where vue-router 4 would discard it', () => {
      mount()
      expect(editCallFor(2)[2].params).not.toHaveProperty('parentId')
    })

    it('leaves a standalone SLA edit link unscoped', () => {
      mount()
      expect(editCallFor(1)[2].query).toEqual({ parentId: undefined })
    })
  })
})
