import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const { state, getModuleRoute, searchAssetsApi, downloadApi, buildRel, buildFlat, stub } =
  vi.hoisted(() => ({
    stub: (name) => ({ name, template: '<div />' }),
    state: { items: [], password: 'stored-pw' },
    getModuleRoute: vi.fn(),
    searchAssetsApi: vi.fn(),
    downloadApi: vi.fn(),
    buildRel: vi.fn((...a) => ({ rel: a })),
    buildFlat: vi.fn((q) => ({ flat: q })),
  }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => `tc:${k}`,
    __t: (k) => `__${k}`,
  }),
}))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: {
      get value() {
        return state.password
      },
    },
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/duration', () => ({ default: (v, u, f) => `dur(${v},${f})` }))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (v) => `enc(${v})` }))
vi.mock('@modules/asset/asset-api', () => ({ searchAssetsApi }))
vi.mock('@src/modules/reports/reports-api', () => ({ downloadApi }))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: buildRel,
  buildFlatQualificationStructure: buildFlat,
}))

vi.mock('../history-toolbar.vue', () => ({
  getDefaultHistoryDateRange: (type) => ({ startDate: `s:${type}`, endDate: `e:${type}` }),
  default: {
    name: 'HistoryToolbar',
    props: ['type', 'startDate', 'endDate', 'tabOptions', 'loading'],
    emits: ['update:type', 'update:startDate', 'update:endDate', 'apply', 'clear'],
    render() {
      return h('div', { class: 'toolbar' }, [this.$slots.filters?.(), this.$slots.actions?.()])
    },
  },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['fileName', 'downloadFn', 'options', 'defaultData', 'header', 'buttonText'],
    render() {
      return h('div', { class: 'export' }, this.$slots.trigger?.())
    },
  },
}))
vi.mock('@/components/detail-empty-state/detail-empty-state.vue', () => ({
  default: {
    name: 'DetailEmptyState',
    props: ['icon', 'title', 'subtitle'],
    render: () => h('div'),
  },
}))
vi.mock('@components/audit/audit-timeline.vue', () => ({
  default: {
    name: 'AuditTimeline',
    props: ['items', 'parentId', 'moduleName'],
    render() {
      return h(
        'div',
        { class: 'timeline' },
        (this.items || []).map((item) => this.$slots.action?.({ item }))
      )
    },
  },
}))
vi.mock('../view-change-log.vue', () => ({
  default: {
    name: 'ViweChangeLog',
    props: ['type', 'componentId', 'actionType', 'componentDetailsId', 'moduleName'],
    render: () => h('div'),
  },
}))
vi.mock('../../propery-component-list/property-component-provider.vue', () => ({
  default: {
    name: 'PropertyComponentProvider',
    render() {
      return h('section', this.$slots.default?.())
    },
  },
}))
vi.mock('../repair-history-view-drawer.vue', () => ({
  default: {
    name: 'RepairHistoryViewDrawer',
    props: ['show', 'history'],
    emits: ['update:show'],
    render: () => h('div'),
  },
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', props: ['name', 'link'], render: () => h('div') },
}))
vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: {
    name: 'AssetPickerDrawer',
    props: ['modelValue', 'moduleName', 'fetchFn'],
    render: () => h('div'),
  },
}))
vi.mock('@components/data-picker/asset-movement-repair-type-picker.vue', () => ({
  default: stub('AssetMovementRepairTypePicker'),
}))
vi.mock('@components/data-picker/asset-movement-type-picker.vue', () => ({
  default: stub('AssetMovementTypePicker'),
}))
vi.mock('@components/data-picker/movement-status-picker.vue', () => ({
  default: stub('MovementStatusPicker'),
}))
vi.mock('@components/data-picker/asset-movement-returnable-type-picker.vue', () => ({
  default: stub('AssetMovementReturnableTypePicker'),
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({ default: stub('VendorPicker') }))

import Constants from '@/constants'
import HistoryListContainer from '../history-list-container.vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'asTable', 'columns', 'resourceName', 'skeleton', 'scrollable'],
  setup(_, { expose }) {
    const refresh = vi.fn()
    expose({ refresh })
    return { refresh }
  },
  render() {
    const slots = this.$slots
    const items = state.items
    const out = [
      slots['add-controls']?.({ refreshList: this.$attrs.onRefresh || (() => {}), items }),
    ]
    out.push(h('div', { class: 'no-data' }, slots['no-data']?.()))
    if (this.asTable) {
      items.forEach((item, i) => {
        out.push(
          h(
            'div',
            { class: 'row', key: i },
            (this.columns || []).map((c) =>
              h('span', { class: `cell-${c.key}` }, slots[c.key]?.({ item }))
            )
          )
        )
      })
    } else {
      out.push(slots['list-items']?.({ items }))
    }
    return h('div', out)
  },
}
const passthrough = (name, tag = 'div') => ({
  name,
  render() {
    return h(tag, this.$slots.default?.())
  },
})

const stubs = {
  FlotoCrudContainer: CrudStub,
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['label', 'id'],
    render() {
      return h('div', { class: 'fi' }, this.$slots.default?.())
    },
  },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    render: () => h('div'),
  },
  FlotoRequesterPicker: stub('FlotoRequesterPicker'),
  FlotoStatusPicker: { name: 'FlotoStatusPicker', props: ['moduleName'], render: () => h('div') },
  FlotoLocationPicker: stub('FlotoLocationPicker'),
  FlotoDepartmentPicker: stub('FlotoDepartmentPicker'),
  FlotoDrawer: {
    name: 'FlotoDrawer',
    props: ['open'],
    emits: ['hide'],
    render() {
      return h('div', { class: 'drawer', 'data-open': String(this.open) }, [
        this.$slots.trigger?.(),
        this.$slots.default?.(),
        this.$slots.actions?.({ hide: () => this.$emit('hide') }),
      ])
    },
  },
  FlotoAnchorLink: {
    name: 'FlotoAnchorLink',
    emits: ['click'],
    render() {
      return h('a', { onClick: () => this.$emit('click') }, this.$slots.default?.())
    },
  },
  MTooltip: {
    name: 'MTooltip',
    render() {
      return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    render() {
      return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
    },
  },
  MIcon: {
    name: 'MIcon',
    emits: ['click'],
    render() {
      return h('i', { onClick: () => this.$emit('click') })
    },
  },
}

const base = { resourceId: 5, moduleName: 'asset_hardware', type: 'audit_trail' }
let fetchFn

const mountIt = (props = {}) =>
  mount(HistoryListContainer, { props: { fetchFn, ...base, ...props }, global: { stubs } })

const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })
const cell = (w, key, i = 0) => w.findAll('.row')[i].find(`.cell-${key}`)

beforeEach(() => {
  vi.clearAllMocks()
  state.items = []
  state.password = 'stored-pw'
  fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
  getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
  downloadApi.mockResolvedValue({ ok: 1 })
  searchAssetsApi.mockResolvedValue({ items: [] })
})

describe('history-list-container fetching', () => {
  it('passes the date range, module, resource and paging to the fetch function', async () => {
    const w = mountIt({ type: 'scan_history' })
    await crud(w).props('fetchFn')(20, 40)
    expect(fetchFn).toHaveBeenCalledWith(
      { startDate: 's:scan_history', endDate: 'e:scan_history' },
      'asset_hardware',
      5,
      20,
      40
    )
  })

  it.each([
    [{ applyComponentTypeFilter: true }, { componentType: 'hardware' }],
    [{ applyDiscoveryMethodFilter: true }, { discoveryMethod: 'all' }],
    [
      { applyComponentTypeFilter: true, applyDiscoveryMethodFilter: true },
      { componentType: 'hardware', discoveryMethod: 'all' },
    ],
    [{}, {}],
  ])('filter flags %j add %j to the request', async (flags, extra) => {
    const w = mountIt(flags)
    await crud(w).props('fetchFn')(10, 0)
    expect(fetchFn.mock.calls[0][0]).toEqual({
      startDate: 's:audit_trail',
      endDate: 'e:audit_trail',
      ...extra,
    })
  })

  it('shows the toolbar as loading until the fetch settles', async () => {
    let resolve
    fetchFn.mockReturnValue(new Promise((r) => (resolve = r)))
    const w = mountIt()
    const p = crud(w).props('fetchFn')(10, 0)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'HistoryToolbar' }).props('loading')).toBe(true)
    resolve({ items: [] })
    await p
    await flushPromises()
    expect(w.findComponent({ name: 'HistoryToolbar' }).props('loading')).toBe(false)
  })

  it('stops loading when the fetch fails', async () => {
    fetchFn.mockRejectedValue(new Error('x'))
    const w = mountIt()
    await expect(crud(w).props('fetchFn')(10, 0)).rejects.toThrow('x')
    await flushPromises()
    expect(w.findComponent({ name: 'HistoryToolbar' }).props('loading')).toBe(false)
  })

  it('throws when no fetch function was supplied', () => {
    const w = mountIt({ fetchFn: undefined })
    expect(() => crud(w).props('fetchFn')(10, 0)).toThrow('no fetch function found')
  })

  it('exposes refresh which refreshes the crud list', () => {
    const w = mountIt()
    w.vm.refresh()
    expect(crud(w).vm.refresh).toHaveBeenCalled()
  })
})

describe('history-list-container per history type', () => {
  it.each([
    ['audit_trail', false, [], 'lucide-history', 'no_audit_trail_found'],
    ['change_log', false, [], 'file-text', 'no_change_logs_found'],
    ['scan_history', false, [], 'scan-line', 'no_scan_history_found'],
    [
      'wol_history',
      true,
      ['createdTime', 'executionSource', 'wolStatus', 'remark', 'updatedTime'],
      'zap',
      'no_wol_history_found',
    ],
    [
      'movement_history',
      true,
      [
        'name',
        'requesterId',
        'movementDate',
        'movementType',
        'statusId',
        'fromLocation',
        'toLocation',
        'fromDepartment',
        'toDepartment',
        'returnableType',
      ],
      'asset-movement',
      'no_movement_history_found',
    ],
    [
      'repair_history',
      true,
      [
        'requesterId',
        'referenceNumber',
        'vendorId',
        'movementDate',
        'expectedDate',
        'inWarranty',
        'returnDate',
        'repairType',
        'repairCost',
        'warrantyCovered',
        'replaced',
        'replaceBy',
        'actions',
      ],
      'settings-tool',
      'no_repair_history_found',
    ],
    [
      'asset_utilization_history',
      true,
      ['assetStartTime', 'assetShutDownTime', 'upTimeDuration', 'downTimeDuration', 'updatedTime'],
      'lucide-activity',
      'no_utilization_history_found',
    ],
    ['something_else', false, [], 'lucide-history', 'no_audit_trail_found'],
  ])('%s: table=%s columns=%j empty-state=%s', (type, asTable, keys, icon, key) => {
    const w = mountIt({ type })
    expect(crud(w).props('asTable')).toBe(asTable)
    expect(
      crud(w)
        .props('columns')
        .map((c) => c.key)
    ).toEqual(keys)
    const empty = w.findComponent({ name: 'DetailEmptyState' })
    expect(empty.props()).toMatchObject({ icon, title: key, subtitle: `${key}_subtitle` })
  })
})

describe('history-list-container toolbar and filters', () => {
  it('seeds the date range from the history type', () => {
    const tb = mountIt({ type: 'change_log' }).findComponent({ name: 'HistoryToolbar' })
    expect(tb.props()).toMatchObject({
      startDate: 's:change_log',
      endDate: 'e:change_log',
      type: 'change_log',
    })
  })

  it('forwards type changes and tab options', () => {
    const tabOptions = [{ key: 'a' }]
    const w = mountIt({ tabOptions })
    const tb = w.findComponent({ name: 'HistoryToolbar' })
    expect(tb.props('tabOptions')).toEqual(tabOptions)
    tb.vm.$emit('update:type', 'change_log')
    expect(w.emitted('update:type')[0]).toEqual(['change_log'])
  })

  it('date changes from the toolbar feed the next request', async () => {
    const w = mountIt()
    const tb = w.findComponent({ name: 'HistoryToolbar' })
    tb.vm.$emit('update:startDate', 11)
    tb.vm.$emit('update:endDate', 22)
    await w.vm.$nextTick()
    await crud(w).props('fetchFn')(1, 0)
    expect(fetchFn.mock.calls[0][0]).toMatchObject({ startDate: 11, endDate: 22 })
  })

  it.each([
    [{}, 0, 0],
    [{ applyComponentTypeFilter: true }, 1, 0],
    [{ applyDiscoveryMethodFilter: true }, 0, 1],
    [{ applyComponentTypeFilter: true, applyDiscoveryMethodFilter: true }, 1, 1],
  ])('filters %j render %i type and %i agent pickers', (flags, typeCount, agentCount) => {
    const w = mountIt(flags)
    const items = w.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.filter((i) => i.props('id') === 'type-picker')).toHaveLength(typeCount)
    expect(items.filter((i) => i.props('id') === 'agent-picker')).toHaveLength(agentCount)
  })

  it.each([
    [{}, ['hardware', 'software', 'user']],
    [{ isSnmpAsset: true }, ['hardware']],
    [{ isMobileDeviceAsset: true }, ['hardware', 'software']],
    [{ isSnmpAsset: true, isMobileDeviceAsset: true }, ['hardware']],
  ])('component type options for %j are %j', (flags, keys) => {
    const w = mountIt({ applyComponentTypeFilter: true, ...flags })
    const picker = w.findAllComponents({ name: 'FlotoDropdownPicker' })[0]
    expect(picker.props('options').map((o) => o.key)).toEqual(keys)
  })

  it('offers all three discovery methods', () => {
    const w = mountIt({ applyDiscoveryMethodFilter: true })
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('options')).toEqual([
      { text: '__all', key: 'all' },
      { text: '__agent_less', key: 'agent_less' },
      { text: '__agent_based', key: 'agent_based' },
    ])
  })

  it('clear restores the component type and discovery method filters', async () => {
    const w = mountIt({ applyComponentTypeFilter: true, applyDiscoveryMethodFilter: true })
    const [typePicker, agentPicker] = w.findAllComponents({ name: 'FlotoDropdownPicker' })
    typePicker.vm.$emit('update:modelValue', 'software')
    agentPicker.vm.$emit('update:modelValue', 'agent_less')
    await w.vm.$nextTick()
    await crud(w).props('fetchFn')(1, 0)
    expect(fetchFn.mock.calls[0][0]).toMatchObject({
      componentType: 'software',
      discoveryMethod: 'agent_less',
    })
    w.findComponent({ name: 'HistoryToolbar' }).vm.$emit('clear')
    await w.vm.$nextTick()
    await crud(w).props('fetchFn')(1, 0)
    expect(fetchFn.mock.calls[1][0]).toMatchObject({
      componentType: 'hardware',
      discoveryMethod: 'all',
    })
  })
})

describe('history-list-container export', () => {
  it.each([
    [[], false],
    [[{ id: 1 }], true],
  ])('download button visible with items=%j -> %s', (items, visible) => {
    state.items = items
    expect(mountIt().findComponent({ name: 'ExportButton' }).exists()).toBe(visible)
  })

  it.each([
    ['movement_history', 'movement_history'],
    ['repair_history', 'repair_history'],
    ['wol_history', 'tc:wol_history'],
    ['asset_utilization_history', 'tc:asset_utilization_history'],
    ['change_log', 'tc:change_log'],
    ['scan_history', 'tc:scan_history'],
    ['audit_trail', 'title_audit_trail:{"title":"tc:asset_hardware"}'],
    ['unknown', ''],
  ])('%s exports under the file name %s', (type, name) => {
    state.items = [{ id: 1 }]
    expect(mountIt({ type }).findComponent({ name: 'ExportButton' }).props('fileName')).toBe(name)
  })

  const download = (w, data) => w.findComponent({ name: 'ExportButton' }).props('downloadFn')(data)

  it.each([
    ['movement_history', Constants.ASSET_MOVEMENT],
    ['repair_history', Constants.ASSET_REPAIR_HISTORY],
    ['wol_history', Constants.WOL_HISTORY],
    ['asset_utilization_history', Constants.ASSET_USAGE_DETAILS],
    ['change_log', Constants.ASSET_CHANGE_LOG],
    ['scan_history', Constants.ASSET_SCAN_AUDIT],
    ['audit_trail', Constants.AUDIT],
  ])('%s downloads using its report model', async (type, model) => {
    state.items = [{ id: 1 }]
    const w = mountIt({ type })
    await download(w, { exportFormat: 'csv', enabled: false })
    const [moduleName, body] = downloadApi.mock.calls[0]
    expect(moduleName).toBe('asset_hardware')
    expect(body.model).toBe(model)
    expect(body).toMatchObject({
      exportFormat: 'csv',
      enabled: false,
      attachmentPassword: '',
      auditExportDataRest: {
        refModel: 'asset_hardware',
        refId: 5,
        startDate: `s:${type}`,
        endDate: `e:${type}`,
      },
    })
  })

  it.each([
    [{ enabled: true }, 'enc(stored-pw)'],
    [{ enabled: true, protectedPassword: 'own' }, 'enc(own)'],
    [{ enabled: false, protectedPassword: 'own' }, ''],
  ])('attachment password for %j is %s', async (data, expected) => {
    state.items = [{ id: 1 }]
    await download(mountIt(), { exportFormat: 'pdf', ...data })
    expect(downloadApi.mock.calls[0][1].attachmentPassword).toBe(expected)
  })

  it('change log export carries the selected component type, other types do not', async () => {
    state.items = [{ id: 1 }]
    await download(mountIt({ type: 'change_log' }), { exportFormat: 'pdf' })
    expect(downloadApi.mock.calls[0][1].auditExportDataRest.componentType).toBe('hardware')
    await download(mountIt({ type: 'audit_trail' }), { exportFormat: 'pdf' })
    expect(downloadApi.mock.calls[1][1].auditExportDataRest).not.toHaveProperty('componentType')
  })

  it.each([
    ['scan_history', 'agent_based', true],
    ['scan_history', 'all', false],
    ['audit_trail', 'agent_based', false],
  ])('%s with discovery method %s adds qualification=%s', async (type, method, added) => {
    state.items = [{ id: 1 }]
    const w = mountIt({ type, applyDiscoveryMethodFilter: true })
    w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', method)
    await w.vm.$nextTick()
    await download(w, { exportFormat: 'pdf' })
    const body = downloadApi.mock.calls[0][1]
    if (added) {
      expect(buildRel).toHaveBeenCalledWith('discoveryMethod', 'in', [method], 'enum', 'db')
      expect(body.qualification).toEqual({
        flat: [{ rel: ['discoveryMethod', 'in', [method], 'enum', 'db'] }],
      })
    } else {
      expect(body).not.toHaveProperty('qualification')
    }
  })
})

describe('history-list-container cells', () => {
  const tableWith = (type, item) => {
    state.items = [item]
    return mountIt({ type })
  }

  it.each([
    ['movement_history', 'movementDate', 'movementDate', 5, 'dt(5)'],
    ['movement_history', 'movementDate', 'movementDate', 0, '---'],
    ['repair_history', 'expectedDate', 'expectedDate', 6, 'dt(6)'],
    ['repair_history', 'expectedDate', 'expectedDate', null, '---'],
    ['repair_history', 'returnDate', 'returnDate', 7, 'dt(7)'],
    ['repair_history', 'returnDate', 'returnDate', undefined, '---'],
    ['wol_history', 'createdTime', 'createdTime', 8, 'dt(8)'],
    ['wol_history', 'createdTime', 'createdTime', 0, '---'],
    ['wol_history', 'updatedTime', 'updatedTime', 9, 'dt(9)'],
    ['wol_history', 'updatedTime', 'updatedTime', 0, '---'],
    ['asset_utilization_history', 'assetStartTime', 'assetStartTime', 3, 'dt(3)'],
    ['asset_utilization_history', 'assetStartTime', 'assetStartTime', 0, '---'],
    ['asset_utilization_history', 'assetShutDownTime', 'assetShutDownTime', 4, 'dt(4)'],
    ['asset_utilization_history', 'assetShutDownTime', 'assetShutDownTime', 0, '---'],
    ['asset_utilization_history', 'upTimeDuration', 'upTimeDuration', 90, 'dur(90,false)'],
    ['asset_utilization_history', 'upTimeDuration', 'upTimeDuration', 0, '---'],
    ['asset_utilization_history', 'downTimeDuration', 'downTimeDuration', 12, 'dur(12,false)'],
    ['asset_utilization_history', 'downTimeDuration', 'downTimeDuration', 0, '---'],
    ['wol_history', 'executionSource', 'executionSource', 'Manual', 'Manual'],
    ['wol_history', 'executionSource', 'executionSource', '', '---'],
    ['wol_history', 'remark', 'remark', 'ok', 'ok'],
    ['wol_history', 'remark', 'remark', null, '---'],
    ['repair_history', 'referenceNumber', 'referenceNumber', 'R1', 'R1'],
    ['repair_history', 'referenceNumber', 'referenceNumber', '', '---'],
    ['repair_history', 'repairCost', 'repairCost', 120, '120'],
    ['repair_history', 'repairCost', 'repairCost', 0, '---'],
    ['wol_history', 'wolStatus', 'wolStatus', 'success', 'tc:success'],
  ])('%s/%s with %j renders %s', (type, column, field, value, expected) => {
    const w = tableWith(type, { id: 1, [field]: value })
    expect(cell(w, column).text()).toBe(expected)
  })

  it.each([
    ['inWarranty', true, 'tc:yes'],
    ['inWarranty', false, 'tc:no'],
    ['inWarranty', 'true', 'tc:no'],
    ['warrantyCovered', true, 'tc:yes'],
    ['warrantyCovered', undefined, 'tc:no'],
    ['replaced', true, 'tc:yes'],
    ['replaced', 0, 'tc:no'],
  ])('repair %s=%j renders %s (strict true check)', (field, value, expected) => {
    const w = tableWith('repair_history', { id: 1, [field]: value })
    expect(cell(w, field).text()).toBe(expected)
  })

  it.each([
    [0, '---', false],
    [undefined, '', false],
    [12, '', true],
  ])('replaceBy=%s renders text "%s", picker=%s', (replaceBy, text, picker) => {
    const w = tableWith('repair_history', { id: 1, replaceBy, refModel: 'asset_hardware' })
    expect(cell(w, 'replaceBy').text()).toBe(text)
    const p = cell(w, 'replaceBy').findComponent({ name: 'AssetPickerDrawer' })
    expect(p.exists()).toBe(picker)
    if (picker) expect(p.props()).toMatchObject({ modelValue: 12, moduleName: 'asset_hardware' })
  })

  it('replaced-by picker searches assets through the asset api', async () => {
    const w = tableWith('repair_history', { id: 1, replaceBy: 12, refModel: 'asset_hardware' })
    const fn = cell(w, 'replaceBy').findComponent({ name: 'AssetPickerDrawer' }).props('fetchFn')
    await fn('asset_hardware', { q: 1 }, 10, 5)
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_hardware', { q: 1 }, 10, 5)
  })

  it('movement name links to the movement view and statuses use the movement module', () => {
    const w = tableWith('movement_history', {
      id: 3,
      name: 'MV-3',
      requesterId: 4,
      movementType: 1,
      statusId: 2,
      fromLocation: 1,
      toLocation: 2,
      fromDepartment: 3,
      toDepartment: 4,
      returnableType: 5,
    })
    expect(cell(w, 'name').findComponent({ name: 'ResourceListTitle' }).props()).toMatchObject({
      name: 'MV-3',
      link: { m: 'asset-management', r: 'movement-view', o: { params: { id: 3 } } },
    })
    expect(cell(w, 'requesterId').findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(
      true
    )
    expect(
      cell(w, 'statusId').findComponent({ name: 'FlotoStatusPicker' }).props('moduleName')
    ).toBe('asset_movement')
    expect(
      cell(w, 'returnableType')
        .findComponent({ name: 'AssetMovementReturnableTypePicker' })
        .exists()
    ).toBe(true)
  })

  it('eye action opens the repair history drawer for that row and the drawer can close', async () => {
    const item = { id: 1, repairType: 2 }
    const w = tableWith('repair_history', item)
    const drawer = () => w.findComponent({ name: 'RepairHistoryViewDrawer' })
    expect(drawer().props()).toMatchObject({ show: false, history: null })
    await cell(w, 'actions').findComponent({ name: 'MIcon' }).trigger('click')
    expect(drawer().props('show')).toBe(true)
    expect(drawer().props('history')).toEqual(item)
    drawer().vm.$emit('update:show', false)
    await w.vm.$nextTick()
    expect(drawer().props('show')).toBe(false)
  })
})

describe('history-list-container timeline view', () => {
  it('audit trail renders a plain div wrapper with a timeline and no change drawer', () => {
    state.items = [{ id: 1 }]
    const w = mountIt({ type: 'audit_trail' })
    expect(w.findComponent({ name: 'PropertyComponentProvider' }).exists()).toBe(false)
    const tl = w.findComponent({ name: 'AuditTimeline' })
    expect(tl.props()).toMatchObject({
      parentId: 5,
      moduleName: 'asset_hardware',
      items: [{ id: 1 }],
    })
    expect(w.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(false)
  })

  it('change log wraps the timeline in the property provider and offers a view-change drawer per row', async () => {
    state.items = [
      { id: 1, type: 'cpu', componentId: 9, actionType: 'update', jsonDataId: 33 },
      { id: 2, type: 'ram' },
    ]
    const w = mountIt({ type: 'change_log' })
    expect(w.findComponent({ name: 'PropertyComponentProvider' }).exists()).toBe(true)
    const drawers = w.findAllComponents({ name: 'FlotoDrawer' })
    expect(drawers).toHaveLength(2)
    expect(drawers.map((d) => d.props('open'))).toEqual([false, false])

    await drawers[0].findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    const after = w.findAllComponents({ name: 'FlotoDrawer' })
    expect(after.map((d) => d.props('open'))).toEqual([true, false])
    expect(after[0].findComponent({ name: 'ViweChangeLog' }).props()).toMatchObject({
      type: 'cpu',
      componentId: 9,
      actionType: 'update',
      componentDetailsId: 33,
      moduleName: 'asset_hardware',
    })

    after[0].vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.findAllComponents({ name: 'FlotoDrawer' })[0].props('open')).toBe(false)
  })

  it('done button inside the change drawer closes it', async () => {
    state.items = [{ id: 1, type: 'cpu' }]
    const w = mountIt({ type: 'change_log' })
    await w.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    await w.find('#done-btn').trigger('click')
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })
})
