import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const getModuleRoute = vi.fn((...args) => ({ name: 'movement-view', args }))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement' } }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetTypeOptions: () => [{ key: 'hardware', text: 'Hardware' }],
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', props: ['name', 'link'], template: '<b />' },
}))
vi.mock('@/components/data-picker/asset-movement-type-picker.vue', () => ({
  default: { name: 'AssetMovementTypePicker', props: ['modelValue'], template: '<i />' },
}))
vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', props: ['modelValue'], template: '<i />' },
}))
vi.mock('@/components/table/list-table-custom-field-value.vue', () => ({
  default: { name: 'ListTableCustomFieldValue', props: ['column', 'item'], template: '<i />' },
}))

import ListTableRow from '../../../views/asset-movement/list-table-row.vue'

const stubs = {
  FlotoStatusPicker: { name: 'FlotoStatusPicker', props: ['modelValue'], template: '<i />' },
  FlotoApprovalStatusPicker: {
    name: 'FlotoApprovalStatusPicker',
    props: ['modelValue'],
    template: '<i />',
  },
  FlotoUserDrawer: { name: 'FlotoUserDrawer', props: ['userId'], template: '<i />' },
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
}

const mountRow = (props = {}) =>
  shallowMount(ListTableRow, {
    props: {
      index: 1,
      columnWidths: [],
      moduleName: 'asset_movement',
      item: { id: 7, name: 'MOV' },
      currentCursorPosition: 0,
      selectedItemIds: [],
      onRowClick: vi.fn(),
      toggleSelectItem: vi.fn(),
      update: vi.fn(),
      columns: [{ key: 'name' }],
      ...props,
    },
    global: { stubs },
  })

describe('asset-movement list-table-row', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('row classes and click', () => {
    it.each([
      ['cursor on this row', { currentCursorPosition: 1 }, ['active-cursor'], []],
      ['cursor elsewhere', { currentCursorPosition: 0 }, [], ['active-cursor']],
      ['selected id', { selectedItemIds: [7] }, ['active-item'], []],
      ['active item same id', { activeItem: { id: 7 } }, ['active-item'], []],
      ['active item other id', { activeItem: { id: 9 } }, [], ['active-item']],
    ])('%s', (_, props, has, hasNot) => {
      const tr = mountRow(props).find('tr')
      has.forEach((c) => expect(tr.classes()).toContain(c))
      hasNot.forEach((c) => expect(tr.classes()).not.toContain(c))
    })

    it('calls onRowClick with the item', async () => {
      const onRowClick = vi.fn()
      const wrapper = mountRow({ onRowClick })
      await wrapper.find('tr').trigger('click')
      expect(onRowClick).toHaveBeenCalledWith({ id: 7, name: 'MOV' })
    })

    it('applies width only when a column width is known', () => {
      const wrapper = mountRow({
        columns: [{ key: 'name' }, { key: 'status' }],
        columnWidths: [120, 0],
      })
      const tds = wrapper.findAll('td')
      expect(tds[0].attributes('style')).toContain('width: 120px')
      expect(tds[1].attributes('style') || '').not.toContain('width')
    })
  })

  it('links the name to the movement view route', () => {
    const wrapper = mountRow()
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'movement-view', {
      params: { id: 7 },
    })
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).props('name')).toBe('MOV')
  })

  describe('picker columns propagate updates', () => {
    it.each([
      ['status', 'FlotoStatusPicker', 'statusId', 4, { id: 7, statusId: 4 }],
      ['status', 'FlotoStatusPicker', 'statusId', 0, { id: 7, statusId: null }],
      [
        'approvalStatus',
        'FlotoApprovalStatusPicker',
        'approvalStatus',
        'approved',
        { id: 7, approvalStatus: 'approved' },
      ],
      [
        'approvalStatus',
        'FlotoApprovalStatusPicker',
        'approvalStatus',
        undefined,
        { id: 7, approvalStatus: null },
      ],
      [
        'movementType',
        'AssetMovementTypePicker',
        'movementType',
        'transfer',
        { id: 7, movementType: 'transfer' },
      ],
      [
        'movementType',
        'AssetMovementTypePicker',
        'movementType',
        '',
        { id: 7, movementType: null },
      ],
      ['vendorId', 'VendorPicker', 'vendorId', 3, { id: 7, vendorId: 3 }],
      ['vendorId', 'VendorPicker', 'vendorId', null, { id: 7, vendorId: null }],
    ])('%s -> %s emits %j', async (key, comp, field, value, expected) => {
      const update = vi.fn()
      const wrapper = mountRow({ columns: [{ key }], item: { id: 7, [field]: 'cur' }, update })
      const picker = wrapper.findComponent({ name: comp })
      expect(picker.props('modelValue')).toBe('cur')
      picker.vm.$emit('update:modelValue', value)
      expect(update).toHaveBeenCalledWith(expected)
    })
  })

  describe('requester column', () => {
    it.each([
      ['no requester id', undefined, {}, '---'],
      ['unknown requester', 5, {}, '---'],
      ['legacy string', 5, { 5: 'Jane' }, 'Jane'],
      ['name and email', 5, { 5: { name: 'Jane', email: 'j@x.io' } }, 'Jane (j@x.io)'],
      ['name and logon', 5, { 5: { name: 'Jane', userLogOnName: 'jl' } }, 'Jane (jl)'],
      ['name only', 5, { 5: { name: 'Jane' } }, 'Jane'],
      ['contact only', 5, { 5: { email: 'j@x.io' } }, 'j@x.io'],
      ['empty object', 5, { 5: {} }, '---'],
    ])('%s', (_, requesterId, requesterMap, text) => {
      const wrapper = mountRow({
        columns: [{ key: 'requesterId' }],
        item: { id: 7, requesterId },
        requesterMap,
      })
      expect(wrapper.find('td').text()).toContain(text)
    })
  })

  describe('location columns', () => {
    it.each([
      ['fromLocation', 'known', { fromLocation: 2 }, { 2: 'HQ' }, 'HQ'],
      ['fromLocation', 'unmapped', { fromLocation: 3 }, { 2: 'HQ' }, '---'],
      ['fromLocation', 'missing', {}, { 2: 'HQ' }, '---'],
      ['toLocation', 'known', { toLocation: 2 }, { 2: 'HQ' }, 'HQ'],
      ['toLocation', 'unmapped', { toLocation: 3 }, {}, '---'],
      ['toLocation', 'missing', {}, {}, '---'],
    ])('%s %s', (key, _, extra, locationMap, text) => {
      const wrapper = mountRow({
        columns: [{ key }],
        item: { id: 7, ...extra },
        locationMap,
      })
      expect(wrapper.find('td').text()).toBe(text)
    })
  })

  describe('date columns', () => {
    it.each(['movementDate', 'expectedDate', 'createdTime', 'updatedTime', 'closedDate'])(
      '%s shows --- for 0 and a formatted date otherwise',
      (key) => {
        expect(
          mountRow({ columns: [{ key }], item: { id: 7, [key]: 0 } })
            .find('td')
            .text()
        ).toBe('---')
        expect(
          mountRow({ columns: [{ key }], item: { id: 7, [key]: 1700 } })
            .find('td')
            .text()
        ).toBe('dt:1700')
      }
    )
  })

  describe('assetType column', () => {
    it.each([
      ['known', 'hardware', 'Hardware'],
      ['unknown', 'other', ''],
      ['missing', undefined, '---'],
    ])('%s', (_, assetType, text) => {
      const wrapper = mountRow({ columns: [{ key: 'assetType' }], item: { id: 7, assetType } })
      expect(wrapper.find('td').text()).toBe(text)
    })
  })

  it('renders the creator via user drawer', () => {
    const wrapper = mountRow({
      columns: [{ key: 'createdById' }],
      item: { id: 7, createdById: 12 },
    })
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(12)
  })

  describe('custom and unknown columns', () => {
    it('numeric key renders custom field value with fieldValueDetails', () => {
      const item = { id: 7, fieldValueDetails: { 55: 'x' } }
      const wrapper = mountRow({ columns: [{ key: '55' }], item })
      const cf = wrapper.findComponent({ name: 'ListTableCustomFieldValue' })
      expect(cf.props('item')).toEqual({ 55: 'x' })
    })

    it('numeric key without details falls back to empty object', () => {
      const wrapper = mountRow({ columns: [{ key: '55' }] })
      expect(wrapper.findComponent({ name: 'ListTableCustomFieldValue' }).props('item')).toEqual({})
    })

    it('unknown key shows the missing-slot message', () => {
      expect(
        mountRow({ columns: [{ key: 'bogus' }] })
          .find('td')
          .text()
      ).toBe('Column Slot Missing!')
    })
  })
})
