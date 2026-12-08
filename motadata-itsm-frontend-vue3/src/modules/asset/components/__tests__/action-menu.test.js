import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const state = vi.hoisted(() => ({
  assetTypes: [],
  ciTypes: [],
  tenant: {},
  allowed: [],
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => `__${k}` }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({}) }))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: state.assetTypes } }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: { value: state.ciTypes } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: state.tenant },
    myAllowedModules: { value: state.allowed },
  }),
}))
vi.mock('../../asset-api', () => ({
  establishRDPSessionApi: vi.fn(),
  syncWarrantyApi: vi.fn(),
  updateEoslDataApi: vi.fn(),
}))
vi.mock('@utils/qrcode', () => ({ gotToPrint: vi.fn() }))

import Bus from '@utils/emitter'
import Constants from '@/constants'
import { gotToPrint } from '@utils/qrcode'
import { establishRDPSessionApi, syncWarrantyApi } from '../../asset-api'
import ActionMenu from '../action-menu.vue'
import Print from '../action-menu-items/print.vue'
import Archive from '../action-menu-items/archive.vue'
import RemoteDesktop from '../action-menu-items/remote-desktop.vue'
import RdpHistory from '../action-menu-items/rdp-history.vue'
import ChangeBarcode from '../action-menu-items/change-barcode.vue'
import ReconcileDrawer from '../action-menu-items/reconcile.vue'
import UsedByHistoryDrawer from '../action-menu-items/used-by-history-drawer.vue'
import ActionHistoryDrawer from '../action-menu-items/action-history-drawer.vue'
import LocationHistoryDrawer from '../action-menu-items/location-history-drawer.vue'
import ExcludeIncludeFromScan from '../action-menu-items/exclude-include-from-scan.vue'
import ScanNow from '../action-menu-items/scan-now.vue'
import WakeUpNow from '../action-menu-items/wake-up-now.vue'
import RunVarianceDetection from '../action-menu-items/run-variance-detection.vue'
import GenerateQrCode from '../action-menu-items/generate-qrcode.vue'
import SyncWarranty from '../action-menu-items/sync-warranty.vue'
import SystemAction from '../action-menu-items/system-action.vue'
import TransitionDrawer from '@components/transition/transition-drawer.vue'
import ApprovalAction from '@components/approval/approval-action.vue'

const HW = Constants.ASSET_HARDWARE

const MDropdown = {
  name: 'MDropdown',
  props: ['open'],
  emits: ['show', 'openChange'],
  template: '<div><slot name="trigger" /><slot name="menu" /></div>',
}
const FlotoActionMenuWrapper = {
  name: 'FlotoActionMenuWrapper',
  methods: { updateMenuItems: vi.fn() },
  template: '<div><slot /></div>',
}

const hwAsset = (o = {}) => ({
  id: 5,
  name: 'PC-5',
  ciName: 'CI-5',
  assetTypeId: 1,
  ipAddress: '10.0.0.5',
  origin: 'agent',
  agentActiveStatus: 'active',
  ...o,
})

const mountMenu = (o = {}) =>
  shallowMount(ActionMenu, {
    props: {
      moduleName: HW,
      asset: hwAsset(),
      assetConfigInfo: { property: ['computer_property_group'], discoveryDeviceProtocol: 'wmi' },
      ...o,
    },
    global: { stubs: { MDropdown, FlotoActionMenuWrapper } },
  })

const has = (w, cmp) => w.findComponent(cmp).exists()
const groups = (w) => w.findAll('.action-menu-group').map((g) => g.text())
const separators = (w) => w.findAll('.action-menu-separator').length

const menuItemById = (w, id) =>
  w.findAllComponents({ name: 'MMenuItem' }).find((m) => m.attributes('id') === id)

beforeEach(() => {
  state.assetTypes = [
    { id: 1, systemName: 'Windows Desktop' },
    { id: 2, systemName: 'Chromebook Laptop' },
    { id: 3, systemName: 'Printer' },
  ]
  state.ciTypes = [
    { id: 10, systemName: 'Hardware', children: [{ id: 11, systemName: 'Server CI' }] },
    { id: 20, systemName: 'Business', children: [{ id: 21, systemName: 'Service' }] },
  ]
  state.tenant = {}
  state.allowed = []
  vi.clearAllMocks()
})

describe('ActionMenu trigger and dropdown state', () => {
  it('renders nothing but the drawers when disabled', () => {
    const w = mountMenu({ disabled: true })
    expect(w.findComponent({ name: 'MDropdown' }).exists()).toBe(false)
    expect(has(w, TransitionDrawer)).toBe(true)
  })

  it('exposes the system actions with the reboot label override', () => {
    const actions = mountMenu().vm.systemActions
    expect(actions.map((a) => a.action)).toEqual(['lock', 'restart', 'shutdown', 'sleep'])
    expect(actions.find((a) => a.action === 'restart').label).toBe('reboot')
  })

  it('opens and closes through the dropdown openChange', async () => {
    const w = mountMenu()
    const dd = w.findComponent({ name: 'MDropdown' })
    expect(dd.props('open')).toBe(false)
    dd.vm.$emit('openChange', true)
    await nextTick()
    expect(dd.props('open')).toBe(true)
    dd.vm.$emit('openChange', false)
    await nextTick()
    expect(dd.props('open')).toBe(false)
  })

  it('refreshes the keyboard items of the wrapper when the menu shows', () => {
    const w = mountMenu()
    const spy = vi.spyOn(w.findComponent(FlotoActionMenuWrapper).vm, 'updateMenuItems')
    w.findComponent({ name: 'MDropdown' }).vm.$emit('show')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('closes the dropdown when an item reports a trigger', async () => {
    const w = mountMenu()
    const dd = w.findComponent({ name: 'MDropdown' })
    dd.vm.$emit('openChange', true)
    await nextTick()
    w.findComponent(Print).vm.$emit('trigger')
    await nextTick()
    expect(dd.props('open')).toBe(false)
  })
})

describe('ActionMenu item visibility', () => {
  it.each([
    ['approval allowed on hardware with permission', HW, [`${HW}.create.approval`], {}, true],
    ['approval permission missing', HW, [], {}, false],
    [
      'approval on non-IT',
      Constants.ASSET_NON_IT,
      [`${Constants.ASSET_NON_IT}.create.approval`],
      {},
      true,
    ],
    ['approval on cmdb', Constants.CMDB, [`${Constants.CMDB}.create.approval`], {}, true],
    [
      'approval not offered for software',
      Constants.ASSET_SOFTWARE,
      [`${Constants.ASSET_SOFTWARE}.create.approval`],
      {},
      false,
    ],
  ])('ask for approval: %s', (_, moduleName, allowed, _x, shown) => {
    state.allowed = allowed
    const w = mountMenu({ moduleName })
    expect(!!menuItemById(w, 'ask-for-approval')).toBe(shown)
  })

  it('treats missing allowed modules as no permission', () => {
    state.allowed = undefined
    expect(menuItemById(mountMenu(), 'ask-for-approval')).toBeUndefined()
  })

  it.each([
    [HW, {}, true],
    [HW, { barCode: 'X' }, false],
    [Constants.ASSET_CONSUMABLE, {}, false],
    [Constants.CMDB, {}, false],
    [Constants.ASSET_NON_IT, {}, true],
  ])('add barcode on %s with %j -> %s', (moduleName, asset, shown) => {
    expect(has(mountMenu({ moduleName, asset: hwAsset(asset) }), ChangeBarcode)).toBe(shown)
  })

  it.each([
    [{ qrCodeSupport: true }, {}, HW, true],
    [{ qrCodeSupport: false }, {}, HW, false],
    [{ qrCodeSupport: true }, { inReview: true }, HW, false],
    [{ qrCodeSupport: true }, {}, Constants.CMDB, false],
  ])('generate qr code tenant=%j asset=%j module=%s -> %s', (tenant, asset, moduleName, shown) => {
    state.tenant = tenant
    expect(has(mountMenu({ moduleName, asset: hwAsset(asset) }), GenerateQrCode)).toBe(shown)
  })

  it.each([
    ['hardware always', HW, 1, true],
    ['cmdb with a hardware ci type', Constants.CMDB, 11, true],
    ['cmdb with a non-hardware ci type', Constants.CMDB, 21, false],
    ['cmdb with an unknown ci type', Constants.CMDB, 999, false],
    ['software', Constants.ASSET_SOFTWARE, 1, false],
  ])('sync warranty: %s', (_, moduleName, ciTypeId, shown) => {
    const w = mountMenu({ moduleName, asset: hwAsset({ ciTypeId }) })
    expect(has(w, SyncWarranty)).toBe(shown)
  })

  it('handles empty ci type data when deciding warranty sync for cmdb', () => {
    state.ciTypes = undefined
    expect(has(mountMenu({ moduleName: Constants.CMDB }), SyncWarranty)).toBe(false)
  })

  it.each([
    ['computer group', { property: ['computer_property_group'] }, {}, {}, true],
    ['mobile group', { property: ['mobile_device_property_group'] }, {}, {}, true],
    ['snmp protocol', { discoveryDeviceProtocol: 'snmp' }, {}, {}, true],
    ['no property info', {}, {}, {}, false],
    ['other protocol', { property: [], discoveryDeviceProtocol: 'wmi' }, {}, {}, false],
    [
      'cloud aws',
      { property: ['computer_property_group'], discoveryDeviceProtocol: 'aws' },
      {},
      {},
      false,
    ],
    [
      'cloud azure',
      { property: ['computer_property_group'], discoveryDeviceProtocol: 'azure' },
      {},
      {},
      false,
    ],
    ['disabled', { property: ['computer_property_group'] }, { disabled: true }, {}, false],
    ['chromebook', { property: ['computer_property_group'] }, {}, { assetTypeId: 2 }, false],
  ])('scan now / exclude from scan: %s', (_, cfg, props, asset, shown) => {
    const w = mountMenu({ assetConfigInfo: cfg, asset: hwAsset(asset), ...props })
    expect(has(w, ScanNow)).toBe(shown)
    expect(has(w, ExcludeIncludeFromScan)).toBe(shown)
  })

  it('hides scan now but keeps the exclude toggle for an already excluded asset', () => {
    const w = mountMenu({ asset: hwAsset({ excludedFromScan: true }) })
    expect(has(w, ScanNow)).toBe(false)
    expect(has(w, ExcludeIncludeFromScan)).toBe(true)
  })

  it('detects chromebooks on cmdb through the ci type collection', () => {
    state.ciTypes = [{ id: 30, systemName: 'Chromebook Laptop' }]
    const w = mountMenu({
      moduleName: Constants.CMDB,
      asset: hwAsset({ ciTypeId: 30 }),
      assetConfigInfo: { property: ['computer_property_group'] },
    })
    expect(has(w, ScanNow)).toBe(false)
  })

  it.each([
    ['under change control', { underChangeControl: true }, HW, {}, true],
    ['not under change control', {}, HW, {}, false],
    ['disabled', { underChangeControl: true }, HW, { disabled: true }, false],
    ['not hardware', { underChangeControl: true }, Constants.ASSET_NON_IT, {}, false],
  ])('variance detection: %s', (_, asset, moduleName, props, shown) => {
    const w = mountMenu({ moduleName, asset: hwAsset(asset), ...props })
    expect(has(w, RunVarianceDetection)).toBe(shown)
  })

  it('shows variance detection after the bus announces it and hides it again', async () => {
    const w = mountMenu()
    expect(has(w, RunVarianceDetection)).toBe(false)
    Bus.emit('asset:run-variance-detection', true)
    await nextTick()
    expect(has(w, RunVarianceDetection)).toBe(true)
    Bus.emit('asset:run-variance-detection', false)
    await nextTick()
    expect(has(w, RunVarianceDetection)).toBe(false)
  })

  it('stops listening to the bus once unmounted', async () => {
    const w = mountMenu()
    w.unmount()
    expect(() => Bus.emit('asset:run-variance-detection', true)).not.toThrow()
  })

  it.each([
    ['agent origin', { origin: 'agent', agentActiveStatus: undefined }, HW, true],
    ['active agent status', { origin: 'manual', agentActiveStatus: 'active' }, HW, true],
    ['agent not applicable', { origin: 'manual', agentActiveStatus: 'not_applicable' }, HW, false],
    ['no agent info', { origin: 'manual', agentActiveStatus: undefined }, HW, false],
    ['non hardware', { origin: 'agent' }, Constants.ASSET_NON_IT, false],
  ])('system power actions: %s', (_, asset, moduleName, shown) => {
    const w = mountMenu({ moduleName, asset: hwAsset(asset) })
    expect(w.findAllComponents(SystemAction).length).toBe(shown ? 4 : 0)
  })

  it('passes each system action with its icon and label key', () => {
    const items = mountMenu().findAllComponents(SystemAction)
    expect(items.map((i) => i.props('systemAction'))).toEqual([
      'lock',
      'restart',
      'shutdown',
      'sleep',
    ])
    expect(items.map((i) => i.props('labelKey'))).toEqual(['', 'reboot', '', ''])
    expect(items[1].props('iconName')).toBe('undo')
  })

  it.each([
    ['wmi on hardware', HW, 'wmi', true],
    ['wmi on cmdb', Constants.CMDB, 'wmi', false],
    ['snmp', HW, 'snmp', false],
  ])('wake up now: %s', (_, moduleName, protocol, shown) => {
    const w = mountMenu({
      moduleName,
      assetConfigInfo: { property: ['computer_property_group'], discoveryDeviceProtocol: protocol },
    })
    expect(has(w, WakeUpNow)).toBe(shown)
  })

  it.each([
    ['rdp-capable with ip', HW, { assetTypeId: 1, ipAddress: '1.1.1.1' }, true],
    ['no ip', HW, { assetTypeId: 1, ipAddress: '' }, false],
    ['non rdp type', HW, { assetTypeId: 3 }, false],
    ['unknown type', HW, { assetTypeId: 99 }, false],
    ['cmdb never', Constants.CMDB, { assetTypeId: 1 }, false],
  ])('remote desktop and rdp history: %s', (_, moduleName, asset, shown) => {
    const w = mountMenu({ moduleName, asset: hwAsset(asset) })
    expect(has(w, RemoteDesktop)).toBe(shown)
  })

  it('handles empty asset type data when checking rdp support', () => {
    state.assetTypes = undefined
    expect(has(mountMenu(), RemoteDesktop)).toBe(false)
  })

  it.each([
    ['hardware from agent', HW, 'agent', true],
    ['hardware purchased', HW, 'purchase', false],
    ['non-IT', Constants.ASSET_NON_IT, 'agent', false],
  ])('reconcile: %s', (_, moduleName, origin, shown) => {
    const w = mountMenu({ moduleName, asset: hwAsset({ origin }) })
    expect(w.text().includes('reconcile')).toBe(shown)
  })

  it.each([
    [HW, true],
    [Constants.ASSET_NON_IT, true],
    [Constants.CMDB, true],
    [Constants.ASSET_SOFTWARE, false],
    [Constants.ASSET_CONSUMABLE, false],
  ])('ownership history on %s -> %s', (moduleName, shown) => {
    const w = mountMenu({ moduleName })
    expect(!!menuItemById(w, 'used-by-history')).toBe(shown)
    expect(!!menuItemById(w, 'location-history')).toBe(shown)
  })

  it.each([
    ['agent hardware', HW, 'agent', true],
    ['manual hardware', HW, 'manual', false],
    ['agent non-IT', Constants.ASSET_NON_IT, 'agent', false],
  ])('action history: %s', (_, moduleName, origin, shown) => {
    const w = mountMenu({ moduleName, asset: hwAsset({ origin }) })
    expect(w.text().includes('action_history')).toBe(shown)
  })

  it.each([
    ['normal', {}, {}, true, true],
    ['asset in review', { inReview: true }, {}, false, false],
    ['ci in review', { ciInReview: true }, {}, false, true],
    ['disabled keeps print but there is no menu', {}, { disabled: true }, false, false],
  ])('record group (%s)', (_, asset, props, archive, print) => {
    const w = mountMenu({ asset: hwAsset(asset), ...props })
    expect(has(w, Archive)).toBe(archive)
    expect(has(w, Print)).toBe(print)
  })

  it('forwards asset identity to print and archive', () => {
    const w = mountMenu({ asset: hwAsset({ assetTypeId: 1, ciTypeId: 11, origin: 'agent' }) })
    expect(w.findComponent(Print).props()).toMatchObject({
      assetTypeId: 1,
      ciTypeId: 11,
      resourceId: 5,
      moduleName: HW,
    })
    expect(w.findComponent(Archive).props('assetOrigin')).toBe('agent')
  })
})

describe('ActionMenu groups and separators', () => {
  it('shows every group heading and rule for a fully featured hardware asset', () => {
    state.allowed = [`${HW}.create.approval`]
    const w = mountMenu()
    expect(groups(w)).toEqual(['actions', 'power', 'remote', 'history', 'workflow', 'record'])
    expect(separators(w)).toBe(5)
  })

  it('shows only workflow and record for a bare software asset', () => {
    const w = mountMenu({
      moduleName: Constants.ASSET_SOFTWARE,
      asset: hwAsset({
        origin: 'manual',
        agentActiveStatus: undefined,
        ipAddress: '',
        barCode: 'x',
      }),
      assetConfigInfo: {},
    })
    expect(groups(w)).toEqual(['workflow', 'record'])
    expect(separators(w)).toBe(1)
  })

  it('starts with the power group, without a rule above it, when no actions precede it', () => {
    const w = mountMenu({
      moduleName: Constants.ASSET_NON_IT,
      asset: hwAsset({ barCode: 'x', ipAddress: '' }),
      assetConfigInfo: { property: [], discoveryDeviceProtocol: 'wmi' },
    })
    expect(groups(w)).toEqual(['power', 'history', 'workflow', 'record'])
    expect(separators(w)).toBe(3)
    expect(w.find('.action-menu').element.firstElementChild.className).toBe('action-menu-group')
  })

  it('omits the record group when the asset is in review', () => {
    const w = mountMenu({ asset: hwAsset({ inReview: true }) })
    expect(groups(w)).not.toContain('record')
  })
})

describe('ActionMenu interactions', () => {
  const openDrawerFromItem = async (w, id, drawer) => {
    expect(w.findComponent(drawer).props('show')).toBe(false)
    menuItemById(w, id).vm.$emit('click')
    await nextTick()
    expect(w.findComponent(drawer).props('show')).toBe(true)
    w.findComponent(drawer).vm.$emit('update:show', false)
    await nextTick()
    expect(w.findComponent(drawer).props('show')).toBe(false)
  }

  it('opens the approval drawer, then emits approval-changed and closes when done', async () => {
    state.allowed = [`${HW}.create.approval`]
    const w = mountMenu()
    const dd = w.findComponent({ name: 'MDropdown' })
    dd.vm.$emit('openChange', true)
    await nextTick()
    menuItemById(w, 'ask-for-approval').vm.$emit('click')
    await nextTick()
    expect(dd.props('open')).toBe(false)
    expect(w.findComponent(ApprovalAction).props('show')).toBe(true)
    w.findComponent(ApprovalAction).vm.$emit('done')
    await nextTick()
    expect(w.findComponent(ApprovalAction).props('show')).toBe(false)
    expect(w.emitted('approval-changed')).toHaveLength(1)
  })

  it('names the approval target by asset name, or ci name on cmdb', () => {
    expect(mountMenu().findComponent(ApprovalAction).props()).toMatchObject({
      resourceName: 'PC-5',
      parentId: 5,
      moduleName: HW,
    })
    const cmdb = mountMenu({ moduleName: Constants.CMDB })
    expect(cmdb.findComponent(ApprovalAction).props('resourceName')).toBe('CI-5')
    expect(cmdb.findComponent(TransitionDrawer).props('resourceName')).toBe('CI-5')
  })

  it('opens the used-by history drawer', () =>
    openDrawerFromItem(mountMenu(), 'used-by-history', UsedByHistoryDrawer))
  it('opens the location history drawer', () =>
    openDrawerFromItem(mountMenu(), 'location-history', LocationHistoryDrawer))
  it('opens the status transition drawer', () =>
    openDrawerFromItem(mountMenu(), 'status-transition', TransitionDrawer))

  it.each([
    ['rdp_history', RdpHistory],
    ['reconcile', ReconcileDrawer],
    ['action_history', ActionHistoryDrawer],
  ])('opens the drawer behind the %s link and closes it again', async (label, drawer) => {
    const w = mountMenu()
    // action-history-drawer.vue is named 'LocationHistoryDrawer' too, so name lookup is ambiguous
    const drawerCmp = () => w.findAllComponents(drawer).at(-1)
    const link = w
      .findAllComponents({ name: 'FlotoAnchorLink' })
      .find((l) => l.attributes('aria-label') === label)
    expect(drawerCmp().props('show')).toBe(false)
    link.vm.$emit('click')
    await nextTick()
    expect(drawerCmp().props('show')).toBe(true)
    drawerCmp().vm.$emit('update:show', false)
    await nextTick()
    expect(drawerCmp().props('show')).toBe(false)
  })

  it('re-emits refresh from reconcile and barcode, and update from barcode', () => {
    const w = mountMenu()
    w.findComponent(ReconcileDrawer).vm.$emit('refresh')
    w.findComponent(ChangeBarcode).vm.$emit('refresh')
    w.findComponent(ChangeBarcode).vm.$emit('submit', { barCode: 'Z' })
    expect(w.emitted('refresh')).toHaveLength(2)
    expect(w.emitted('update')).toEqual([[{ barCode: 'Z' }]])
  })

  it.each([
    ['archive', Archive, { id: 1 }, [[{ id: 1 }]]],
    ['variance-detection', RunVarianceDetection, undefined, [[]]],
  ])('forwards %s done event', (event, cmp, payload, expected) => {
    const w = mountMenu({ asset: hwAsset({ underChangeControl: true }) })
    w.findComponent(cmp).vm.$emit('done', payload)
    expect(w.emitted(event)).toEqual(expected)
  })

  it.each([
    [false, true],
    [true, false],
  ])('toggles excludedFromScan (currently %s -> %s)', (current, next) => {
    const w = mountMenu({ asset: hwAsset({ excludedFromScan: current }) })
    w.findComponent(ExcludeIncludeFromScan).vm.$emit('done')
    expect(w.emitted('update')).toEqual([[{ excludedFromScan: next }]])
  })
})

describe('ActionMenu handlers passed to items', () => {
  it('sends the print job for the asset with the chosen template', async () => {
    state.tenant = { qrCodeSupport: true }
    const w = mountMenu()
    await expect(
      w.findComponent(GenerateQrCode).props('handleGenerateQrcode')(77)
    ).resolves.toBeUndefined()
    expect(gotToPrint).toHaveBeenCalledWith({ assetIds: [5], moduleName: HW, templateId: 77 })
  })

  it('syncs warranty for this asset', async () => {
    syncWarrantyApi.mockResolvedValue('ok')
    const w = mountMenu()
    await expect(w.findComponent(SyncWarranty).props('handleSyncWarranty')(3)).resolves.toBe('ok')
    expect(syncWarrantyApi).toHaveBeenCalledWith(3, 5)
  })

  it('propagates a warranty sync failure to the item', async () => {
    syncWarrantyApi.mockRejectedValue(new Error('nope'))
    const w = mountMenu()
    await expect(w.findComponent(SyncWarranty).props('handleSyncWarranty')(3)).rejects.toThrow(
      'nope'
    )
  })

  it.each([
    ['with a reason', 'maintenance', { reason: 'maintenance' }],
    ['without a reason', undefined, {}],
    ['with an empty reason', '', {}],
  ])('opens the rdp session %s in a new tab', async (_, reason, body) => {
    establishRDPSessionApi.mockResolvedValue({ url: 'http://rdp/session' })
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const w = mountMenu()
    await w.findComponent(RemoteDesktop).props('handleRemoteDasktopAction')(reason)
    await flushPromises()
    expect(establishRDPSessionApi).toHaveBeenCalledWith(5, body)
    expect(open).toHaveBeenCalledWith('http://rdp/session', '_blank')
    open.mockRestore()
  })

  it('does not open a tab when the rdp session cannot be established', async () => {
    establishRDPSessionApi.mockRejectedValue(new Error('denied'))
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const w = mountMenu()
    await expect(
      w.findComponent(RemoteDesktop).props('handleRemoteDasktopAction')('r')
    ).rejects.toThrow('denied')
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })
})
