import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const { isPortalLogin, tenantPrefrences, getModuleRoute } = vi.hoisted(() => ({
  isPortalLogin: { value: false },
  tenantPrefrences: { value: {} },
  getModuleRoute: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => (k ? `tc:${k}` : ''), t: (k) => k }),
}))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isPortalLogin }) }))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences }),
}))
vi.mock('@/filters/datetime', () => ({
  default: (v, tz, withTime) => `DT(${v},${withTime === false ? 'date' : 'full'})`,
}))
vi.mock('@/filters/bytes', () => ({ default: (v, unit) => `${v}${unit}` }))

import Constants from '@constants'
import ListTableRow from '../list-table-row.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ManufacturerPicker from '@/components/data-picker/manufacturer-picker.vue'
import HertzPicker from '@/components/data-picker/hertz-picker.vue'
import AssetGroupPicker from '@/components/data-picker/asset-group-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import AssetConditionPicker from '@/components/data-picker/asset-condition-picker.vue'
import SoftwareTypePicker from '@/components/data-picker/software-type-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import UsedByPicker from '@/modules/asset/components/used-by-picker.vue'
import BarcodeQrcodeRenderer from '@/modules/asset/components/barcode-qrcode-renderer.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'

const baseItem = { id: 7, name: 'Laptop-1', model: Constants.ASSET_HARDWARE }

const mountRow = (columnKey, itemOverrides = {}, props = {}) => {
  const handlers = {
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
  }
  const columns = props.columns || [{ key: columnKey }]
  const wrapper = shallowMount(ListTableRow, {
    props: {
      index: 0,
      columnWidths: [],
      moduleName: Constants.ASSET_HARDWARE,
      item: { ...baseItem, ...itemOverrides },
      currentCursorPosition: -1,
      selectedItemIds: [],
      selectable: false,
      ...handlers,
      ...props,
      columns,
    },
    global: {
      provide: { activeTechniciansContext: { activeTechnicians: ['t1'] } },
    },
  })
  return { wrapper, ...handlers }
}

const cellText = (w) => w.find('td').text()
const attr = (cmp, name) => {
  const attrs = cmp.vm.$attrs
  const camel = name.replace(/-(\w)/g, (_, c) => c.toUpperCase())
  return name in attrs ? attrs[name] : attrs[camel]
}

beforeEach(() => {
  isPortalLogin.value = false
  tenantPrefrences.value = {}
  getModuleRoute.mockReset()
  getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
})

describe('ListTableRow row chrome', () => {
  it.each([
    ['cursor row', { currentCursorPosition: 0 }, ['active-cursor'], []],
    ['selected id', { selectedItemIds: [7] }, ['active-item'], ['active-cursor']],
    ['active item', { activeItem: { id: 7 } }, ['active-item'], ['active-cursor']],
    ['other active item', { activeItem: { id: 99 } }, [], ['active-item', 'active-cursor']],
    ['neither', {}, [], ['active-item', 'active-cursor']],
  ])('applies row classes for %s', (_, props, has, hasNot) => {
    const { wrapper } = mountRow('version', {}, props)
    const tr = wrapper.find('tr')
    has.forEach((c) => expect(tr.classes()).toContain(c))
    hasNot.forEach((c) => expect(tr.classes()).not.toContain(c))
  })

  it('forwards the row click with the item', async () => {
    const { wrapper, onRowClick } = mountRow('version')
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
  })

  it('renders a selection checkbox only when selectable and reflects selection', () => {
    const off = mountRow('version', {}, { selectable: false }).wrapper
    expect(off.findComponent({ name: 'MCheckbox' }).exists()).toBe(false)

    const on = mountRow('version', {}, { selectable: true, selectedItemIds: [7] }).wrapper
    expect(attr(on.findComponent({ name: 'MCheckbox' }), 'checked')).toBe(true)
    const unchecked = mountRow('version', {}, { selectable: true }).wrapper
    expect(attr(unchecked.findComponent({ name: 'MCheckbox' }), 'checked')).toBe(false)
  })

  it('toggles selection through the checkbox change', () => {
    const { wrapper, toggleSelectItem } = mountRow('version', {}, { selectable: true })
    wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')
    expect(toggleSelectItem).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
  })

  it('applies a pixel width only to columns that have a measured width', () => {
    const { wrapper } = mountRow(
      'version',
      {},
      {
        columns: [{ key: 'version' }, { key: 'barcode' }],
        columnWidths: [120, 0],
      }
    )
    const tds = wrapper.findAll('td')
    expect(tds[0].attributes('style')).toContain('width: 120px')
    expect(tds[1].attributes('style') || '').not.toContain('width')
  })

  it('passes column class and align to the cell', () => {
    const { wrapper } = mountRow(
      'version',
      {},
      {
        columns: [{ key: 'version', class: 'my-col', align: 'right' }],
      }
    )
    const td = wrapper.find('td')
    expect(td.classes()).toContain('my-col')
    expect(td.attributes('align')).toBe('right')
  })

  it('shows a placeholder for an unknown column key', () => {
    expect(cellText(mountRow('mystery').wrapper)).toBe('Column Slot Missing!')
  })
})

describe('ListTableRow titles and links', () => {
  it('links the name to the asset view for technicians, scoped by module', () => {
    const { wrapper } = mountRow('name')
    expect(getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
      params: { id: 7, assetType: Constants.ASSET_HARDWARE },
    })
    const title = wrapper.findComponent(ResourceListTitle)
    expect(title.props('name')).toBe('Laptop-1')
    expect(title.props('link')).toEqual({
      m: 'asset',
      r: 'view',
      o: { params: { id: 7, assetType: Constants.ASSET_HARDWARE } },
    })
  })

  it('drops the link for portal users', () => {
    isPortalLogin.value = true
    const { wrapper } = mountRow('name')
    expect(wrapper.findComponent(ResourceListTitle).props('link')).toBe('')
    expect(getModuleRoute).not.toHaveBeenCalled()
  })

  it.each([
    ['technician', false, true],
    ['portal', true, false],
  ])('ciName links to the cmdb view for %s', (_, portal, linked) => {
    isPortalLogin.value = portal
    const { wrapper } = mountRow('ciName', { ciName: 'CI-1' })
    const title = wrapper.findComponent(ResourceListTitle)
    expect(title.props('name')).toBe('CI-1')
    if (linked) {
      expect(getModuleRoute).toHaveBeenCalledWith('cmdb', 'view', {
        params: { id: 7, ciType: Constants.CMDB },
      })
    } else {
      expect(title.props('link')).toBe('')
    }
  })
})

describe('ListTableRow barcode and qr', () => {
  it.each([
    ['barcode present', { barCode: 'B1' }, {}, true],
    ['qr supported without barcode', {}, { qrCodeSupport: true }, true],
    ['neither', {}, {}, false],
    ['qr support off', { barCode: '' }, { qrCodeSupport: false }, false],
  ])('renderer vs placeholder: %s', (_, item, prefs, renders) => {
    tenantPrefrences.value = prefs
    const { wrapper } = mountRow('barcodeAndQrcode', { ...item, model: 'asset_hardware' })
    const renderer = wrapper.findComponent(BarcodeQrcodeRenderer)
    expect(renderer.exists()).toBe(renders)
    if (renders) expect(renderer.props('moduleName')).toBe('asset_hardware')
    else expect(cellText(wrapper)).toBe('---')
  })

  it('treats a missing tenant preference object as no qr support', () => {
    tenantPrefrences.value = undefined
    const { wrapper } = mountRow('barcodeAndQrcode')
    expect(cellText(wrapper)).toBe('---')
  })
})

describe('ListTableRow agent status dot', () => {
  it.each([
    ['active', '#6bda7b'],
    ['not_active', '#ffe000'],
    ['not_applicable', ''],
    ['something_else', ''],
    [undefined, ''],
  ])('displayName dot colour for %s', (status, colour) => {
    const { wrapper } = mountRow('displayName', { displayName: 'Dev', agentActiveStatus: status })
    expect(attr(wrapper.findComponent({ name: 'FlotoDot' }), 'bg')).toBe(colour)
    expect(cellText(wrapper)).toBe('Dev')
  })

  it('ciDisplayName shares the status dot', () => {
    const { wrapper } = mountRow('ciDisplayName', {
      ciDisplayName: 'CI Dev',
      agentActiveStatus: 'active',
    })
    expect(attr(wrapper.findComponent({ name: 'FlotoDot' }), 'bg')).toBe('#6bda7b')
    expect(cellText(wrapper)).toBe('CI Dev')
  })
})

describe('ListTableRow plain value cells', () => {
  it.each([
    ['version', 'version', '1.2'],
    ['barcode', 'barCode', 'BC-9'],
    ['ipAddress', 'ipAddress', '10.0.0.1'],
    ['hostName', 'hostName', 'host'],
    ['computerUuid', 'computerUuid', 'uuid-1'],
    ['domainName', 'domainName', 'corp.local'],
    ['agentName', 'agentName', 'agent-x'],
  ])('%s shows the value or a dash', (key, field, value) => {
    expect(cellText(mountRow(key, { [field]: value }).wrapper)).toBe(value)
    expect(cellText(mountRow(key, { [field]: '' }).wrapper)).toBe('---')
  })

  it.each([
    ['availableQuantity', 5],
    ['totalQuantity', 10],
    ['allocatedQuantity', 3],
    ['minQuantity', 2],
  ])('%s renders the raw number', (key, n) => {
    expect(cellText(mountRow(key, { [key]: n }).wrapper)).toBe(String(n))
  })

  it.each([
    ['origin', 'agent', 'tc:agent'],
    ['minQuantityType', 'percentage', 'tc:percentage'],
    ['approvalStatus', 'approved', 'tc:approved'],
    ['ciApprovalStatus', 'pending', 'tc:pending'],
    ['checkerApprovalStatus', 'rejected', 'tc:rejected'],
  ])('%s translates the value and falls back to a dash', (key, value, text) => {
    expect(cellText(mountRow(key, { [key]: value }).wrapper)).toBe(text)
    expect(cellText(mountRow(key, { [key]: null }).wrapper)).toBe('---')
  })

  it('origin shows a dash when the translation is empty', () => {
    expect(cellText(mountRow('origin', { origin: undefined }).wrapper)).toBe('---')
  })

  it.each([
    [['a', 'b'], 'a, b'],
    [[], '---'],
    [undefined, '---'],
  ])('tags %j', (tags, text) => {
    const { wrapper } = mountRow('tags', { tags })
    expect(cellText(wrapper)).toBe(text)
    if (tags && tags.length) expect(wrapper.find('span').attributes('title')).toBe(text)
  })

  it.each([
    ['createdTime', 'createdAt'],
    ['updatedTime', 'updatedAt'],
  ])('%s formats the timestamp with time', (key, field) => {
    expect(cellText(mountRow(key, { [field]: 123 }).wrapper)).toBe('DT(123,full)')
  })

  it.each([
    [0, '---'],
    [500, 'DT(500,full)'],
  ])('lastAgentSyncTime %s', (value, text) => {
    expect(cellText(mountRow('lastAgentSyncTime', { lastAgentSyncTime: value }).wrapper)).toBe(text)
  })

  it('updatedById hands the updater to the user drawer', () => {
    const user = { id: 3 }
    const { wrapper } = mountRow('updatedById', { lastUpdatedByData: user })
    expect(attr(wrapper.findComponent({ name: 'FlotoUserDrawer' }), 'user')).toEqual(user)
  })
})

const dateOnly = [
  ['assignmentTime', null, 'assignmentTime'],
  ['acquitionTime', null, 'acquitionTime'],
  ['HardwarePropertyGroup.auditDate', 'HardwarePropertyGroup', 'auditDate'],
  [
    'HardwarePropertyGroup.warrentyExpirationDate',
    'HardwarePropertyGroup',
    'warrentyExpirationDate',
  ],
  ['HardwarePropertyGroup.warrantyStartDate', 'HardwarePropertyGroup', 'warrantyStartDate'],
  ['HardwarePropertyGroup.warrantySyncLastDate', 'HardwarePropertyGroup', 'warrantySyncLastDate'],
  ['NonITPropertyGroup.auditDate', 'NonITPropertyGroup', 'auditDate'],
  ['NonITPropertyGroup.warrentyExpirationDate', 'NonITPropertyGroup', 'warrentyExpirationDate'],
  ['NonITPropertyGroup.warrantyStartDate', 'NonITPropertyGroup', 'warrantyStartDate'],
  ['EoslPropertyGroup.releaseDate', 'EoslPropertyGroup', 'releaseDate'],
  ['EoslPropertyGroup.endOfActiveSupportDate', 'EoslPropertyGroup', 'endOfActiveSupportDate'],
  ['EoslPropertyGroup.endOfLifeDate', 'EoslPropertyGroup', 'endOfLifeDate'],
  ['EoslPropertyGroup.endOfExtendedSupportDate', 'EoslPropertyGroup', 'endOfExtendedSupportDate'],
]
const buildNested = (group, field, value) =>
  group ? { [group]: { [field]: value } } : { [field]: value }

describe('ListTableRow date cells', () => {
  it.each(dateOnly)('%s renders a date-only value or a dash', (key, group, field) => {
    expect(cellText(mountRow(key, buildNested(group, field, 99)).wrapper)).toBe('DT(99,date)')
    expect(cellText(mountRow(key, buildNested(group, field, null)).wrapper)).toBe('---')
  })

  it.each(dateOnly.filter(([, g]) => g))('%s tolerates a missing property group', (key) => {
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it('lastRebootTime keeps the time portion', () => {
    const key = 'ComputerPropertyGroup.lastRebootTime'
    expect(cellText(mountRow(key, { ComputerPropertyGroup: { lastRebootTime: 5 } }).wrapper)).toBe(
      'DT(5,full)'
    )
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it.each([
    ['lastQRAndBarcodeScanDate', 8, 'DT(8,full)'],
    ['lastQRAndBarcodeScanDate', 0, '---'],
  ])('%s=%s', (key, value, text) => {
    expect(cellText(mountRow(key, { [key]: value }).wrapper)).toBe(text)
  })
})

describe('ListTableRow nested text and size cells', () => {
  it.each([
    ['HardwarePropertyGroup.serialNumber', 'HardwarePropertyGroup', 'serialNumber'],
    ['ComputerPropertyGroup.osVersion', 'ComputerPropertyGroup', 'osVersion'],
    ['ComputerPropertyGroup.lastLoggedInUser', 'ComputerPropertyGroup', 'lastLoggedInUser'],
    ['ComputerPropertyGroup.cpuCoreCount', 'ComputerPropertyGroup', 'cpuCoreCount'],
    ['MotherboardComponent.serialNumber', 'MotherboardComponent', 'serialNumber'],
    ['MotherboardComponent.version', 'MotherboardComponent', 'version'],
    ['ComputerSystemComponent.modelName', 'ComputerSystemComponent', 'modelName'],
    ['ComputerSystemComponent.systemFamily', 'ComputerSystemComponent', 'systemFamily'],
    ['NonITPropertyGroup.serialNumber', 'NonITPropertyGroup', 'serialNumber'],
  ])('%s', (key, group, field) => {
    expect(cellText(mountRow(key, buildNested(group, field, 'val')).wrapper)).toBe('val')
    expect(cellText(mountRow(key, buildNested(group, field, '')).wrapper)).toBe('---')
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it.each([
    ['ComputerPropertyGroup.memorySize', 'ComputerPropertyGroup', 'memorySize'],
    ['ComputerPropertyGroup.diskSize', 'ComputerPropertyGroup', 'diskSize'],
    ['RamPropertyGroup.totalSize', 'RamPropertyGroup', 'totalSize'],
  ])('%s is formatted in GB', (key, group, field) => {
    expect(cellText(mountRow(key, buildNested(group, field, 16)).wrapper)).toBe('16gb')
    expect(cellText(mountRow(key, buildNested(group, field, 0)).wrapper)).toBe('---')
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it('osArchitecture is translated', () => {
    const key = 'ComputerPropertyGroup.osArchitecture'
    expect(
      cellText(mountRow(key, { ComputerPropertyGroup: { osArchitecture: 'x64' } }).wrapper)
    ).toBe('tc:x64')
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it('eoslStatus is translated', () => {
    const key = 'EoslPropertyGroup.eoslStatus'
    expect(cellText(mountRow(key, { EoslPropertyGroup: { eoslStatus: 'eol' } }).wrapper)).toBe(
      'tc:eol'
    )
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it.each([
    ['HardwarePropertyGroup.manufacturerId', 'HardwarePropertyGroup', 'manufacturerId'],
    ['ComputerPropertyGroup.osManufacturer', 'ComputerPropertyGroup', 'osManufacturer'],
    ['MotherboardComponent.manufacturerId', 'MotherboardComponent', 'manufacturerId'],
    ['ComputerSystemComponent.manufacturerId', 'ComputerSystemComponent', 'manufacturerId'],
  ])('%s shows a read-only manufacturer when set', (key, group, field) => {
    const set = mountRow(key, buildNested(group, field, 42)).wrapper
    const picker = set.findComponent(ManufacturerPicker)
    expect(picker.props('modelValue')).toBe(42)
    expect(attr(picker, 'disabled')).not.toBe(false)
    expect(mountRow(key).wrapper.findComponent(ManufacturerPicker).exists()).toBe(false)
    expect(cellText(mountRow(key).wrapper)).toBe('---')
  })

  it('cpuSpeed renders a read-only GHz picker only when present', () => {
    const key = 'ComputerPropertyGroup.cpuSpeed'
    const set = mountRow(key, { ComputerPropertyGroup: { cpuSpeed: 3.2 } }).wrapper
    const picker = set.findComponent(HertzPicker)
    expect(picker.props('modelValue')).toBe(3.2)
    expect(picker.props('unit')).toBe('ghz')
    const empty = mountRow(key).wrapper
    expect(empty.findComponent(HertzPicker).exists()).toBe(false)
    expect(cellText(empty)).toBe('---')
  })
})

describe('ListTableRow editable pickers', () => {
  const pickers = [
    ['assetTypeId', 'FlotoAssetTypePicker', 'assetTypeId', 5],
    ['ciTypeId', 'FlotoCITypePicker', 'ciTypeId', 6],
    ['statusId', 'FlotoStatusPicker', 'statusId', 3],
    ['ciStatusId', 'FlotoStatusPicker', 'ciStatusId', 4],
    ['impactId', 'FlotoImpactPicker', 'impactId', 2],
    ['managedById', 'FlotoTechnicianPicker', 'managedById', 8],
    ['managedByGroupId', 'FlotoTechnicianGroupPicker', 'managedByGroupId', 9],
    ['locationId', 'FlotoLocationPicker', 'locationId', 11],
    ['assignedDepartmentId', 'FlotoDepartmentPicker', 'assignedDepartmentId', 12],
    ['swCategoryId', 'FlotoCategoryPicker', 'swCategoryId', 13],
    ['categoryId', 'FlotoCategoryPicker', 'categoryId', 14],
  ]

  it.each(pickers)(
    '%s picker pushes the change as an update for this item',
    (key, name, field, value) => {
      const { wrapper, update } = mountRow(key)
      wrapper.findComponent({ name }).vm.$emit('update:model-value', value)
      expect(update).toHaveBeenCalledWith({ id: 7, [field]: value })
    }
  )

  const classPickers = [
    ['assetCondition', AssetConditionPicker, 'assetCondition', 'good', 'good'],
    ['companyId', CompanyPicker, 'companyId', 4, 4],
    ['assignedUserIds', UsedByPicker, 'assignedUserIds', [1, 2], [1, 2]],
    ['assetGroupId', AssetGroupPicker, 'assetGroupId', 4, 4],
    ['assetGroupId', AssetGroupPicker, 'assetGroupId', 0, null],
    ['vendorId', VendorPicker, 'vendorId', 4, 4],
    ['vendorId', VendorPicker, 'vendorId', undefined, null],
    ['ciGroupId', AssetGroupPicker, 'ciGroupId', 0, null],
    ['swTypeId', SoftwareTypePicker, 'swTypeId', 0, null],
  ]

  it.each(classPickers)('%s picker via component (%j -> %j)', (key, cmp, field, emitted, sent) => {
    const { wrapper, update } = mountRow(key)
    wrapper.findComponent(cmp).vm.$emit('update:model-value', emitted)
    expect(update).toHaveBeenCalledWith({ id: 7, [field]: sent })
  })

  it('assetCondition passes undefined for an empty value', () => {
    const w = mountRow('assetCondition', { assetCondition: '' }).wrapper
    expect(w.findComponent(AssetConditionPicker).props('modelValue')).toBeUndefined()
  })

  it('assignedUserIds passes undefined when none are assigned', () => {
    const w = mountRow('assignedUserIds', { assignedUserIds: null }).wrapper
    expect(w.findComponent(UsedByPicker).props('modelValue')).toBeUndefined()
  })

  it('lastQRAndBarcodeScanBy is always read-only', () => {
    const w = mountRow('lastQRAndBarcodeScanBy', { lastQRAndBarcodeScanBy: 4 }).wrapper
    const picker = w.findComponent({ name: 'FlotoRequesterPicker' })
    expect(attr(picker, 'disabled')).not.toBe(false)
    expect(attr(picker, 'model-value')).toBe(4)
  })

  it('lastQRAndBarcodeScanBy forwards picker changes as assignedUserIds', () => {
    const { wrapper, update } = mountRow('lastQRAndBarcodeScanBy')
    wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:model-value', 3)
    expect(update).toHaveBeenCalledWith({ id: 7, assignedUserIds: 3 })
  })

  it('managedById passes the active technicians and group from context', () => {
    const w = mountRow('managedById', { managedByGroupId: 77 }).wrapper
    const picker = w.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(attr(picker, 'active-technicians')).toEqual(['t1'])
    expect(attr(picker, 'group-id')).toBe(77)
  })

  it('asset type picker restricts choices by the item model and shows the icon', () => {
    const w = mountRow('assetTypeId', { assetTypeId: 5 }).wrapper
    expect(attr(w.findComponent({ name: 'FlotoAssetTypePicker' }), 'available-asset-type')).toBe(
      'Hardware'
    )
    expect(w.findComponent(AssetTypeIcon).props('assetTypeId')).toBe(5)
  })

  it('ci type picker shows the ci icon', () => {
    const w = mountRow('ciTypeId', { ciTypeId: 6 }).wrapper
    expect(w.findComponent(AssetTypeIcon).props('ciTypeId')).toBe(6)
  })

  it('categoryId scopes to asset for asset sub-modules and keeps other modules as-is', () => {
    const asset = mountRow('categoryId', {}, { moduleName: Constants.ASSET_SOFTWARE }).wrapper
    expect(attr(asset.findComponent({ name: 'FlotoCategoryPicker' }), 'module-name')).toBe(
      Constants.ASSET
    )
    const cmdb = mountRow('categoryId', {}, { moduleName: Constants.CMDB }).wrapper
    expect(attr(cmdb.findComponent({ name: 'FlotoCategoryPicker' }), 'module-name')).toBe(
      Constants.CMDB
    )
  })

  it.each([
    [Constants.ASSET_HARDWARE, Constants.ASSET],
    [Constants.ASSET_SOFTWARE, Constants.ASSET],
    [Constants.ASSET_NON_IT, Constants.ASSET],
    [Constants.ASSET_CONSUMABLE, Constants.ASSET],
    [Constants.CMDB, Constants.CMDB],
  ])('parent module for %s is %s', (moduleName, expected) => {
    const w = mountRow('categoryId', {}, { moduleName }).wrapper
    expect(attr(w.findComponent({ name: 'FlotoCategoryPicker' }), 'module-name')).toBe(expected)
  })

  it.each([
    ['archived', { archived: true }, {}, true],
    ['portal user', {}, { portal: true }, true],
    ['disabled prop', {}, { disabled: true }, true],
    ['editable', {}, {}, false],
  ])('pickers are locked for %s', (_, item, opts, locked) => {
    isPortalLogin.value = Boolean(opts.portal)
    const w = mountRow('impactId', item, { disabled: Boolean(opts.disabled) }).wrapper
    expect(Boolean(attr(w.findComponent({ name: 'FlotoImpactPicker' }), 'disabled'))).toBe(locked)
  })

  it.each([
    ['archived', { archived: true }, {}, Constants.ASSET_HARDWARE, true],
    ['change module', {}, {}, Constants.CHANGE, true],
    ['portal user', {}, { portal: true }, Constants.ASSET_HARDWARE, true],
    ['disabled prop', {}, { disabled: true }, Constants.ASSET_HARDWARE, true],
    ['editable', {}, {}, Constants.ASSET_HARDWARE, false],
  ])('status picker is locked for %s', (_, item, opts, moduleName, locked) => {
    isPortalLogin.value = Boolean(opts.portal)
    const w = mountRow('statusId', item, { moduleName, disabled: Boolean(opts.disabled) }).wrapper
    const picker = w.findComponent({ name: 'FlotoStatusPicker' })
    expect(Boolean(attr(picker, 'disabled'))).toBe(locked)
    expect(attr(picker, 'module-name')).toBe(Constants.ASSET)
  })

  it('ci status picker is scoped to cmdb', () => {
    const w = mountRow('ciStatusId').wrapper
    expect(attr(w.findComponent({ name: 'FlotoStatusPicker' }), 'module-name')).toBe(Constants.CMDB)
  })

  it.each([
    ['archived', { archived: true }, false, true],
    ['linked license', { softwareLicenseId: 4 }, false, true],
    ['portal user', {}, true, true],
    ['editable', {}, false, false],
  ])('software type picker is locked for %s', (_, item, portal, locked) => {
    isPortalLogin.value = portal
    const w = mountRow('swTypeId', item).wrapper
    expect(attr(w.findComponent(SoftwareTypePicker), 'disabled')).toBe(locked)
  })
})

describe('ListTableRow custom fields and creator', () => {
  it('delegates numeric column keys to the custom field renderer', () => {
    const column = { key: '1024', label: 'Custom' }
    const { wrapper } = mountRow('1024', {}, { columns: [column] })
    const cmp = wrapper.findComponent(ListTableCustomFieldValue)
    expect(cmp.props()).toMatchObject({ moduleName: Constants.ASSET_HARDWARE, column })
    expect(cmp.props('item')).toMatchObject({ id: 7 })
  })

  it.each([
    ['digits with letters', '12ab'],
    ['dotted', '1.5'],
  ])('does not treat %s as a custom field', (_, key) => {
    const { wrapper } = mountRow(key)
    expect(wrapper.findComponent(ListTableCustomFieldValue).exists()).toBe(false)
    expect(cellText(wrapper)).toBe('Column Slot Missing!')
  })

  it('technicians see the creator through the user drawer', () => {
    const { wrapper } = mountRow('createdById', { createdBy: 12 })
    expect(attr(wrapper.findComponent({ name: 'FlotoUserDrawer' }), 'user-id')).toBe(12)
    expect(wrapper.findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(false)
  })

  it.each([
    [-93102, 'tc:system'],
    [12, '---'],
  ])('portal users see a read-only requester picker (creator %s)', (createdBy, placeholder) => {
    isPortalLogin.value = true
    const { wrapper } = mountRow('createdById', { createdBy })
    const picker = wrapper.findComponent({ name: 'FlotoRequesterPicker' })
    expect(attr(picker, 'placeholder')).toBe(placeholder)
    expect(attr(picker, 'model-value')).toBe(createdBy)
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
  })
})
