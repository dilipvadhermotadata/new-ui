import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: `${m}.${n}`, params: opts?.params })),
  }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (val) => String(val) }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => (val ? String(val) : ''),
}))

vi.mock('../../helpers/status', () => ({
  getPurchaseStatusSystemName: {
    closed: 'Closed',
    cancelled: 'Cancelled',
    archived: 'Archived',
  },
}))

const purchaseStatuses = [
  { id: 5, systemName: 'Ordered' },
  { id: 8, systemName: 'Closed' },
  { id: 9, systemName: 'Cancelled' },
]

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatusFromId: (moduleName, id) =>
      moduleName === 'purchase' ? purchaseStatuses.find((s) => s.id === id) : undefined,
  }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<div />',
    props: ['name', 'link', 'externalLink', 'internalLink'],
  },
}))

vi.mock('@/components/table/list-table-custom-field-value.vue', () => ({
  default: {
    name: 'ListTableCustomFieldValue',
    template: '<div />',
    props: ['moduleName', 'column', 'item'],
  },
}))

vi.mock('@/components/data-picker/cost-center-picker.vue', () => ({
  default: {
    name: 'CostCenterPicker',
    template: '<div />',
    props: ['modelValue', 'disabled', 'placeholder', 'size'],
  },
}))

vi.mock('@/components/data-picker/gl-code-picker.vue', () => ({
  default: {
    name: 'GlCodePicker',
    template: '<div />',
    props: ['modelValue', 'disabled', 'placeholder', 'size'],
  },
}))

import ListTableRow from '../../components/list-table-row.vue'

describe('ListTableRow', () => {
  const defaultItem = {
    id: 1,
    name: 'PO-001',
    displayName: 'Purchase Order 001',
    vendorId: 10,
    archived: false,
  }

  const defaultProps = {
    index: 0,
    columnWidths: [],
    moduleName: 'purchase',
    item: { ...defaultItem },
    selectedItemIds: [],
    activeItem: undefined,
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
    columns: [{ key: 'name' }],
    vendorList: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ListTableRow, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('vendorName returns --- when no vendorId', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, vendorId: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.vendorName).toBe('---')
  })

  it('vendorName returns --- when vendorId but not in vendorList', () => {
    const wrapper = mountComponent({
      item: { ...defaultItem, vendorId: 99 },
      vendorList: [{ id: 10, name: 'V001', displayName: 'Vendor 1' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.vendorName).toBe('---')
  })

  it('vendorName returns formatted name when vendor found in list', () => {
    const wrapper = mountComponent({
      item: { ...defaultItem, vendorId: 10 },
      vendorList: [{ id: 10, name: 'V001', displayName: 'Vendor 1' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.vendorName).toBe('V001: Vendor 1')
  })

  it('isPurchaseDisabled is false by default (not archived, not closed/cancelled)', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(false)
  })

  it('isPurchaseDisabled is true when item is archived', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, archived: true } })
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled is true when statusId resolves to Closed', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, statusId: 8 } })
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled is true when statusId resolves to Cancelled', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, statusId: 9 } })
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(true)
  })

  it('purchaseStatus resolves the status system name from statusId', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, statusId: 5 } })
    const state = wrapper.vm.$.setupState
    expect(state.purchaseStatus).toBe('Ordered')
  })

  it('purchaseStatus returns empty string when no statusId', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.purchaseStatus).toBe('')
  })
})

// The existing block only ever renders the `name` column, so the rest of the
// column matrix — and every picker's update wiring — is never rendered.
describe('ListTableRow — column matrix', () => {
  const update = vi.fn()
  const onRowClick = vi.fn()

  const stubs = {
    FlotoStatusPicker: {
      name: 'FlotoStatusPicker',
      props: {
        modelValue: { default: undefined },
        moduleName: { type: String, default: undefined },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="status-picker" />',
    },
    FlotoTechnicianPicker: {
      name: 'FlotoTechnicianPicker',
      props: {
        modelValue: { default: undefined },
        disabled: { type: Boolean, default: false },
        activeTechnicians: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue'],
      template: '<div class="technician-picker" />',
    },
    FlotoApprovalStatusPicker: {
      name: 'FlotoApprovalStatusPicker',
      props: {
        modelValue: { default: undefined },
        disabled: { type: Boolean, default: false },
        placeholder: { type: String, default: undefined },
        size: { type: String, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="approval-picker" />',
    },
    FlotoUserDrawer: {
      name: 'FlotoUserDrawer',
      props: { userId: { default: undefined }, user: { default: undefined } },
      template: '<div class="user-drawer" />',
    },
  }

  const fullItem = {
    id: 1,
    name: 'PO-001',
    displayName: 'Purchase Order 001',
    archived: false,
    statusId: 5,
    orderNumber: 'ORD-9',
    technicianId: 3,
    vendorId: 10,
    currencyId: 2,
    totalCost: 1000,
    createdAt: 1700000001,
    requiredByTime: 1700000002,
    orderedDate: 1700000003,
    receivedDate: 1700000004,
    updatedAt: 1700000005,
    purchaseCloseDate: 1700000006,
    requesterId: 77,
    approvalStatus: 'approved',
    digitalSignatureApprovalStatus: 'signed',
    lastDigitalSignatureApprovedDate: 1700000007,
    costCenter: 'CC-1',
    glCode: 'GL-1',
    shippingCost: 50,
    totalInvoiceAmount: 900,
    totalPaymentAmount: 800,
    tags: ['urgent', 'hardware'],
    invoiceReceived: 'yes',
    paymentStatus: 'paid',
    createdBy: 55,
    lastUpdatedByData: { id: 66, name: 'Updater' },
  }

  const mountRow = (columns, item = fullItem, extra = {}) =>
    shallowMount(ListTableRow, {
      props: {
        index: 0,
        columnWidths: [],
        moduleName: 'purchase',
        selectedItemIds: [],
        activeItem: undefined,
        onRowClick,
        toggleSelectItem: vi.fn(),
        update,
        vendorList: [{ id: 10, name: 'Acme', displayName: 'Acme Corp' }],
        columns,
        item,
        ...extra,
      },
      global: { stubs },
    })

  const cellText = (columns, item) => mountRow(columns, item).find('td').text()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('row behaviour', () => {
    it('calls onRowClick with the item when the row is clicked', async () => {
      const wrapper = mountRow([{ key: 'displayName' }])
      await wrapper.find('tr').trigger('click')
      expect(onRowClick).toHaveBeenCalledWith(fullItem)
    })

    it('marks the row active when its id is selected', () => {
      const wrapper = mountRow([{ key: 'displayName' }], fullItem, { selectedItemIds: [1] })
      expect(wrapper.find('tr').classes()).toContain('active-item')
    })

    it('marks the row active when it is the active item', () => {
      const wrapper = mountRow([{ key: 'displayName' }], fullItem, { activeItem: { id: 1 } })
      expect(wrapper.find('tr').classes()).toContain('active-item')
    })

    it('leaves the row inactive otherwise', () => {
      const wrapper = mountRow([{ key: 'displayName' }], fullItem, { activeItem: { id: 99 } })
      expect(wrapper.find('tr').classes()).not.toContain('active-item')
    })

    it('leaves the row inactive when there is no active item at all', () => {
      const wrapper = mountRow([{ key: 'displayName' }])
      expect(wrapper.find('tr').classes()).not.toContain('active-item')
    })

    it('exposes the row index', () => {
      const wrapper = mountRow([{ key: 'displayName' }], fullItem, { index: 4 })
      expect(wrapper.find('tr').attributes('data-index')).toBe('4')
    })

    it('applies a fixed width when one is configured for the column', () => {
      const wrapper = mountRow([{ key: 'displayName' }], fullItem, { columnWidths: [220] })
      expect(wrapper.find('td').attributes('style')).toBe('width: 220px;')
    })

    it('leaves the width unset when none is configured', () => {
      const wrapper = mountRow([{ key: 'displayName' }])
      expect(wrapper.find('td').attributes('style')).toBeUndefined()
    })

    it('applies the column class and alignment', () => {
      const wrapper = mountRow([{ key: 'displayName', class: 'narrow', align: 'right' }])
      const td = wrapper.find('td')
      expect(td.classes()).toContain('narrow')
      expect(td.attributes('align')).toBe('right')
    })
  })

  describe('name column', () => {
    it('links to the purchase view for a live purchase', () => {
      const wrapper = mountRow([{ key: 'name' }])
      const title = wrapper.findComponent({ name: 'ResourceListTitle' })
      expect(title.props('name')).toBe('PO-001')
      expect(title.props('link')).toEqual({ name: 'purchase.view', params: { id: 1 } })
    })

    it('drops the link for an archived purchase', () => {
      const wrapper = mountRow([{ key: 'name' }], { ...fullItem, archived: true })
      expect(wrapper.findComponent({ name: 'ResourceListTitle' }).props('link')).toBeUndefined()
    })
  })

  describe('picker columns', () => {
    it('shows the status disabled and pushes changes through update', async () => {
      const wrapper = mountRow([{ key: 'statusId' }])
      const picker = wrapper.findComponent({ name: 'FlotoStatusPicker' })
      expect(picker.props('modelValue')).toBe(5)
      expect(picker.props('moduleName')).toBe('purchase')
      expect(picker.props('disabled')).toBe(true)
      await picker.vm.$emit('update:modelValue', 9)
      expect(update).toHaveBeenCalledWith({ id: 1, statusId: 9 })
    })

    it('shows the technician and pushes changes through update', async () => {
      const wrapper = mountRow([{ key: 'technicianId' }])
      const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
      expect(picker.props('modelValue')).toBe(3)
      expect(picker.props('disabled')).toBe(false)
      await picker.vm.$emit('update:modelValue', 8)
      expect(update).toHaveBeenCalledWith({ id: 1, technicianId: 8 })
    })

    it('shows the approval status and pushes changes through update', async () => {
      const wrapper = mountRow([{ key: 'approvalStatus' }])
      const picker = wrapper.findComponent({ name: 'FlotoApprovalStatusPicker' })
      expect(picker.props('modelValue')).toBe('approved')
      expect(picker.props('disabled')).toBe(true)
      expect(picker.props('placeholder')).toBe('---')
      await picker.vm.$emit('update:modelValue', 'rejected')
      expect(update).toHaveBeenCalledWith({ id: 1, approvalStatus: 'rejected' })
    })

    it('shows the cost centre and pushes changes through update', async () => {
      const wrapper = mountRow([{ key: 'costCenter' }])
      const picker = wrapper.findComponent({ name: 'CostCenterPicker' })
      expect(picker.props('modelValue')).toBe('CC-1')
      expect(picker.props('disabled')).toBe(false)
      await picker.vm.$emit('update:modelValue', 'CC-2')
      expect(update).toHaveBeenCalledWith({ id: 1, costCenter: 'CC-2' })
    })

    it('shows the GL code and pushes changes through update', async () => {
      const wrapper = mountRow([{ key: 'glCode' }])
      const picker = wrapper.findComponent({ name: 'GlCodePicker' })
      expect(picker.props('modelValue')).toBe('GL-1')
      expect(picker.props('disabled')).toBe(false)
      await picker.vm.$emit('update:modelValue', 'GL-2')
      expect(update).toHaveBeenCalledWith({ id: 1, glCode: 'GL-2' })
    })

    it.each([
      ['an archived purchase', { archived: true }],
      ['a closed purchase', { statusId: 8 }],
      ['a cancelled purchase', { statusId: 9 }],
    ])('disables the editable pickers for %s', (_label, overrides) => {
      const item = { ...fullItem, ...overrides }
      expect(
        mountRow([{ key: 'technicianId' }], item)
          .findComponent({ name: 'FlotoTechnicianPicker' })
          .props('disabled')
      ).toBe(true)
      expect(
        mountRow([{ key: 'costCenter' }], item)
          .findComponent({ name: 'CostCenterPicker' })
          .props('disabled')
      ).toBe(true)
      expect(
        mountRow([{ key: 'glCode' }], item)
          .findComponent({ name: 'GlCodePicker' })
          .props('disabled')
      ).toBe(true)
    })

    it('passes the injected active technicians to the technician picker', () => {
      const wrapper = shallowMount(ListTableRow, {
        props: {
          index: 0,
          columnWidths: [],
          moduleName: 'purchase',
          selectedItemIds: [],
          onRowClick,
          toggleSelectItem: vi.fn(),
          update,
          columns: [{ key: 'technicianId' }],
          item: fullItem,
          vendorList: [],
        },
        global: {
          stubs,
          provide: { activeTechniciansContext: { activeTechnicians: [{ id: 3 }] } },
        },
      })
      expect(
        wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('activeTechnicians')
      ).toEqual([{ id: 3 }])
    })
  })

  describe('user columns', () => {
    it('shows the requester by id', () => {
      const wrapper = mountRow([{ key: 'requesterId' }])
      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(77)
    })

    it('shows the creator by id', () => {
      const wrapper = mountRow([{ key: 'createdById' }])
      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(55)
    })

    it('shows the last updater from the embedded user data', () => {
      const wrapper = mountRow([{ key: 'updatedById' }])
      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('user')).toEqual({
        id: 66,
        name: 'Updater',
      })
    })
  })

  describe('populated value columns', () => {
    it.each([
      ['displayName', 'Purchase Order 001'],
      ['orderNumber', 'ORD-9'],
      ['vendorId', 'Acme: Acme Corp'],
      ['totalCost', '1000'],
      ['createdAt', '1700000001'],
      ['requiredByTime', '1700000002'],
      ['orderedDate', '1700000003'],
      ['receivedDate', '1700000004'],
      ['updatedAt', '1700000005'],
      ['purchaseCloseDate', '1700000006'],
      ['digitalSignatureApprovalStatus', 'signed'],
      ['lastDigitalSignatureApprovedDate', '1700000007'],
      ['shippingCost', '50'],
      ['totalInvoiceAmount', '900'],
      ['totalPaymentAmount', '800'],
      ['tags', 'urgent, hardware'],
      ['invoiceReceived', 'yes'],
      ['paymentStatus', 'paid'],
    ])('renders the %s column', (key, expected) => {
      expect(cellText([{ key }])).toBe(expected)
    })

    it('titles the tags cell with the full tag list', () => {
      const wrapper = mountRow([{ key: 'tags' }])
      expect(wrapper.find('span').attributes('title')).toBe('urgent, hardware')
    })
  })

  describe('empty value columns', () => {
    const emptyItem = { id: 1, archived: false }

    it.each([
      'orderNumber',
      'vendorId',
      'totalCost',
      'requiredByTime',
      'orderedDate',
      'receivedDate',
      'purchaseCloseDate',
      'digitalSignatureApprovalStatus',
      'lastDigitalSignatureApprovedDate',
      'shippingCost',
      'totalInvoiceAmount',
      'totalPaymentAmount',
      'tags',
    ])('falls back to --- for an empty %s', (key) => {
      expect(cellText([{ key }], emptyItem)).toBe('---')
    })

    it('shows --- when the vendor is not in the vendor list', () => {
      const wrapper = mountRow([{ key: 'vendorId' }], { ...fullItem, vendorId: 999 })
      expect(wrapper.find('td').text()).toBe('---')
    })

    it('shows --- when the vendor list is missing entirely', () => {
      const wrapper = mountRow([{ key: 'vendorId' }], fullItem, { vendorList: undefined })
      expect(wrapper.find('td').text()).toBe('---')
    })
  })

  describe('custom field and unknown columns', () => {
    it('renders a numeric column key through the custom field cell', () => {
      const column = { key: '4211' }
      const wrapper = mountRow([column])
      const cell = wrapper.findComponent({ name: 'ListTableCustomFieldValue' })
      expect(cell.exists()).toBe(true)
      expect(cell.props('moduleName')).toBe('purchase')
      expect(cell.props('column')).toEqual(column)
      expect(cell.props('item')).toEqual(fullItem)
    })

    it('reports a missing slot for an unrecognised column', () => {
      expect(cellText([{ key: 'somethingElse' }])).toBe('Column Slot Missing!')
    })
  })
})
