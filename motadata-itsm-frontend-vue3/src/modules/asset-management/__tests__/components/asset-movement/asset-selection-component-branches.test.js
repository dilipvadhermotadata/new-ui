import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { vi } = await import('vitest')
  return { getDetails: vi.fn(), refresh: vi.fn() }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ tc: (k) => k }) }))
vi.mock('@/modules/asset-management/api/asset-movement-api.js', () => ({
  getAssetMovementInDetailsApi: h.getDetails,
}))
vi.mock('../../../components/asset-movement/asset-list.vue', () => ({
  default: { name: 'AssetsList', template: '<i />' },
}))

import AssetSelectionComponent from '../../../components/asset-movement/asset-selection-component.vue'

const stubs = {
  AssetsList: {
    name: 'AssetsList',
    props: [
      'ids',
      'resource',
      'fetchFn',
      'deleteFn',
      'hiddenColumns',
      'excludedIds',
      'moduleName',
      'perPage',
    ],
    emits: ['selection-change'],
    methods: { refresh: h.refresh },
    template: '<i />',
  },
  FlotoDrawer: {
    name: 'FlotoDrawer',
    props: ['disabled', 'open'],
    emits: ['hide'],
    template:
      '<div><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
  },
  MButton: {
    name: 'MButton',
    props: ['disabled'],
    emits: ['click'],
    template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
}

const mountSel = (props = {}) =>
  shallowMount(AssetSelectionComponent, {
    props: { movement: { movementType: 'asset_transfer' }, assetType: 'hardware', ...props },
    global: { stubs },
  })
const lists = (w) => w.findAllComponents({ name: 'AssetsList' })
const selectedList = (w) => lists(w)[0]
const drawerList = (w) => lists(w)[1]

describe('asset-selection-component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.getDetails.mockResolvedValue({ items: [] })
  })

  describe('hidden columns', () => {
    const SEND_LIST = [
      'statusId',
      'referenceNumber',
      'expectedDate',
      'assetCondition',
      'inWarranty',
      'remarks',
    ]
    const SEND_DRAWER = ['assetTypeId', 'inWarranty', 'referenceNumber', 'expectedDate', 'remarks']
    const RET_LIST = [
      'inWarranty',
      'assetCondition',
      'remarks',
      'statusId',
      'replaced',
      'replaceBy',
      'repairType',
    ]
    const RET_DRAWER = [
      'assetTypeId',
      'assetCondition',
      'remarks',
      'statusId',
      'barCode',
      'repairType',
      'warrantyCovered',
      'replaced',
      'replaceBy',
    ]
    const ALL = [
      ...new Set([...SEND_LIST, ...SEND_DRAWER, ...RET_LIST, ...RET_DRAWER, 'unrelated']),
    ]

    it.each([
      ['send_to_repair', SEND_LIST, SEND_DRAWER],
      ['return_from_repair', RET_LIST, RET_DRAWER],
    ])('%s keeps only the columns it supports', (movementType, listCols, drawerCols) => {
      const w = mountSel({ movement: { movementType }, hiddenColumns: ALL })
      expect(selectedList(w).props('hiddenColumns')).toEqual(listCols)
      expect(drawerList(w).props('hiddenColumns')).toEqual(drawerCols)
    })

    it('only reports columns the parent actually hid', () => {
      const w = mountSel({
        movement: { movementType: 'send_to_repair' },
        hiddenColumns: ['remarks'],
      })
      expect(selectedList(w).props('hiddenColumns')).toEqual(['remarks'])
      expect(drawerList(w).props('hiddenColumns')).toEqual(['remarks'])
    })

    it.each(['asset_transfer', undefined])('%s has no column filtering', (movementType) => {
      const w = mountSel({ movement: { movementType }, hiddenColumns: ALL })
      expect(selectedList(w).props('hiddenColumns')).toEqual([])
      expect(drawerList(w).props('hiddenColumns')).toEqual([])
    })
  })

  describe('drawer', () => {
    it('is closed by default and opens from the add link', async () => {
      const w = mountSel()
      expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
      await w.find('a').trigger('click')
      expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    })

    it.each([
      ['new movement', { movementType: 'asset_transfer' }, undefined],
      ['draft', { id: 1, approvalStatus: 'none' }, false],
      ['approved', { id: 1, approvalStatus: 'approved' }, true],
      ['pre-approved', { id: 1, approvalStatus: 'pre_approved' }, true],
      ['rejected', { id: 1, approvalStatus: 'rejected' }, false],
    ])('disabled state for %s movement', (_, movement, disabled) => {
      const w = mountSel({ movement })
      expect(!!w.findComponent({ name: 'FlotoDrawer' }).props('disabled')).toBe(!!disabled)
    })

    it('hiding it closes and clears the pending selection', async () => {
      const w = mountSel()
      await w.find('a').trigger('click')
      drawerList(w).vm.$emit('selection-change', [{ id: 5 }])
      await flushPromises()
      w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
      expect(w.find('#add-btn').attributes('disabled')).toBeDefined()
    })

    it('excludes already chosen assets from the picker', () => {
      expect(drawerList(mountSel({ modelValue: [1, 2] })).props('excludedIds')).toEqual([1, 2])
    })

    it('uses the asset type as picker module name', () => {
      expect(drawerList(mountSel()).props('moduleName')).toBe('hardware')
    })
  })

  describe('adding assets', () => {
    it.each([
      ['nothing picked', [], [1], true],
      ['only already-selected', [{ id: 1 }], [1], true],
      ['a new asset', [{ id: 2 }], [1], false],
    ])('add button with %s is disabled=%s', async (_, picked, model, disabled) => {
      const w = mountSel({ modelValue: model })
      drawerList(w).vm.$emit('selection-change', picked)
      await flushPromises()
      expect(w.find('#add-btn').attributes('disabled') !== undefined).toBe(disabled)
    })

    it('add emits the combined ids, closes the drawer and re-renders the list', async () => {
      const w = mountSel({ modelValue: [1] })
      await w.find('a').trigger('click')
      const before = selectedList(w).vm
      drawerList(w).vm.$emit('selection-change', [{ id: 2 }, { id: 3 }])
      await flushPromises()
      await w.find('#add-btn').trigger('click')
      expect(w.emitted('update:modelValue')[0][0]).toEqual([1, 2, 3])
      expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
      expect(selectedList(w).vm).not.toBe(before)
    })

    it('cancel hides the drawer', async () => {
      const w = mountSel()
      await w.find('a').trigger('click')
      await w.find('#cancel-btn').trigger('click')
      expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
    })
  })

  describe('selected list', () => {
    it('shows the current ids with the movement as resource and a 1000 page size', () => {
      const movement = { movementType: 'asset_transfer' }
      const l = selectedList(mountSel({ modelValue: [4, 5], movement }))
      expect(l.props('ids')).toEqual([4, 5])
      expect(l.props('resource')).toEqual(movement)
      expect(l.props('perPage')).toBe(1000)
    })

    it('deleting removes the id and resolves', async () => {
      const w = mountSel({ modelValue: [1, 2, 3] })
      await expect(selectedList(w).props('deleteFn')({ id: 2 })).resolves.toEqual({})
      expect(w.emitted('update:modelValue')[0][0]).toEqual([1, 3])
    })

    it('fetches details for the selected assets with the asset type', () => {
      const w = mountSel()
      selectedList(w).props('fetchFn')({ f: 1 }, { c: 1 }, 10, 5)
      expect(h.getDetails).toHaveBeenCalledWith({ f: 1 }, { c: 1 }, 10, 5, 'hardware')
    })

    it('exposed refresh delegates to the selected list', () => {
      mountSel().vm.refresh()
      expect(h.refresh).toHaveBeenCalledTimes(1)
    })

    it('custom trigger slot replaces the add link', () => {
      const w = shallowMount(AssetSelectionComponent, {
        props: { movement: {} },
        slots: { triger: '<button id="own">own</button>' },
        global: { stubs },
      })
      expect(w.find('#own').exists()).toBe(true)
      expect(w.find('a').exists()).toBe(false)
    })
  })

  describe('picker query per movement type', () => {
    const fetchPicker = (w, filters = {}) => {
      drawerList(w).props('fetchFn')(filters, { c: 1 }, 20, 0)
      return filters
    }

    it('send_to_repair: faulty assets from the source location without open movement', () => {
      const w = mountSel({ movement: { movementType: 'send_to_repair', fromLocation: 9 } })
      expect(fetchPicker(w)).toEqual({
        assetCondition: ['faulty'],
        fromLocation: [9],
        movementStatus: ['none'],
      })
    })

    it('send_to_repair without source location sends an empty list', () => {
      const w = mountSel({ movement: { movementType: 'send_to_repair' } })
      expect(fetchPicker(w).fromLocation).toEqual([])
    })

    it.each([
      [{ vendorId: 7 }, [7]],
      [{}, []],
    ])('return_from_repair %j -> vendor filter %j', (extra, vendor) => {
      const w = mountSel({ movement: { movementType: 'return_from_repair', ...extra } })
      expect(fetchPicker(w)).toEqual({ movementStatus: ['in_repair'], assetVendor: vendor })
    })

    it.each([
      [{ fromLocation: 1, fromDepartment: 2 }, [1], [2]],
      [{}, [], []],
    ])('asset_transfer %j', (extra, loc, dep) => {
      const w = mountSel({ movement: { movementType: 'asset_transfer', ...extra } })
      expect(fetchPicker(w)).toEqual({
        assetConditionExcluded: ['faulty'],
        fromLocation: loc,
        fromDepartment: dep,
        movementStatus: ['none'],
      })
    })

    it('other movement types add no filters', () => {
      expect(fetchPicker(mountSel({ movement: { movementType: 'other' } }))).toEqual({})
    })

    it('passes paging, asset type and no deleted ids for a new movement', () => {
      const w = mountSel({ movement: { movementType: 'asset_transfer' } })
      fetchPicker(w)
      expect(h.getDetails).toHaveBeenCalledWith(
        expect.any(Object),
        { c: 1 },
        20,
        0,
        'hardware',
        null
      )
    })

    it('for an existing movement, includes originally-saved assets that were removed', async () => {
      const w = mountSel({
        movement: { id: 1, movementType: 'asset_transfer' },
        modelValue: [1, 2, 3],
      })
      await flushPromises()
      await w.setProps({ modelValue: [1] })
      fetchPicker(w)
      expect(h.getDetails.mock.calls[0][5]).toEqual([2, 3])
    })
  })
})
