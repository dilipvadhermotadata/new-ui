import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/data/qualification', () => ({
  dropdownTypeMap: {
    invoiceStatus: () => ({ options: [{ key: 'yes', text: 'Yes' }] }),
    paymentStatus: () => ({ options: [{ key: 'paid', text: 'Paid' }] }),
  },
}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount, currencyId, mode) => `${Number(amount).toFixed(2)}:${mode}`,
  }),
}))

const findStatusFromId = vi.fn()
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId }),
}))

import { usePurchaseFields } from '@/modules/purchase/composables/usePurchaseFields'

function makeProps(overrides = {}) {
  return { resource: {}, moduleName: 'purchase', disabled: false, ...overrides }
}

function makeApi(props, opts = {}) {
  return usePurchaseFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    isPinned: () => false,
    ...opts,
  })
}

// Anything that is not explicitly gated by `when` must be offered even on an
// empty resource — the panel shows '---' rather than hiding the row.
const ALWAYS_VISIBLE = [
  'status',
  'orderNumber',
  'totalCost',
  'costCenter',
  'requiredByTime',
  'orderedDate',
  'tags',
  'technicianId',
  'vendorId',
  'glCode',
  'invoiceReceived',
  'paymentStatus',
  'totalInvoiceAmount',
  'totalPaymentAmount',
  'receivedDate',
  'purchaseCloseDate',
  'lastDigitalSignatureApprovedDate',
  'createdBy',
  'createdAt',
  'updatedTime',
  'lastUpdatedBy',
]

describe('usePurchaseFields — field table', () => {
  it('exposes every ungated field, in prototype order, with a label and a component', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps())
    expect(api.unpinnedFieldKeys.value).toEqual(ALWAYS_VISIBLE)
    api.unpinnedFieldKeys.value.forEach((key) => {
      expect(api.fieldLabel(key), key).toBeTruthy()
      expect(api.fieldComponent(key), key).toBeTruthy()
    })
  })

  it('renders the status dot from the status store entry', () => {
    findStatusFromId.mockReturnValue({ text: 'Ordered', color: '#0f0', systemName: 'Ordered' })
    const api = makeApi(makeProps({ resource: { statusId: 3 } }))
    expect(api.fieldProps('status')).toEqual({ text: 'Ordered', color: '#0f0' })
  })

  it('falls back to --- for a status the store cannot resolve', () => {
    findStatusFromId.mockReturnValue(undefined)
    const api = makeApi(makeProps({ resource: { statusId: 999 } }))
    expect(api.fieldProps('status').text).toBe('---')
  })

  it('formats money fields with the currency code', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(
      makeProps({
        resource: { totalCost: 100, totalInvoiceAmount: 20, totalPaymentAmount: 0, currencyId: 1 },
      })
    )
    expect(api.fieldProps('totalCost').text).toBe('100.00:code')
    expect(api.fieldProps('totalInvoiceAmount').text).toBe('20.00:code')
    // 0 is a real amount, not "unset".
    expect(api.fieldProps('totalPaymentAmount').text).toBe('0.00:code')
  })

  it('shows --- for money fields the resource has no value for', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps())
    expect(api.fieldProps('totalCost').text).toBe('---')
  })

  it('formats dates through the datetime filter and pairs updated/created with a timeago sub-line', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(
      makeProps({ resource: { requiredByTime: 111, createdAt: 222, updatedTime: 333 } })
    )
    expect(api.fieldProps('requiredByTime').text).toBe('dt:111')
    expect(api.fieldProps('createdAt')).toEqual({ text: 'dt:222', subText: 'ta:222' })
    expect(api.fieldProps('updatedTime')).toEqual({ text: 'dt:333', subText: 'ta:333' })
  })

  it('hides the print template row until the purchase actually has one', () => {
    findStatusFromId.mockReturnValue({})
    expect(makeApi(makeProps()).unpinnedFieldKeys.value).not.toContain('printTemplateId')
    const api = makeApi(makeProps({ resource: { printTemplateId: 4 } }))
    expect(api.unpinnedFieldKeys.value).toContain('printTemplateId')
  })

  it('hides approval and signature rows until those workflows have run', () => {
    findStatusFromId.mockReturnValue({})
    const empty = makeApi(makeProps()).unpinnedFieldKeys.value
    expect(empty).not.toContain('approvalStatus')
    expect(empty).not.toContain('digitalSignatureApprovalStatus')

    const api = makeApi(
      makeProps({
        resource: { approvalStatus: 'pending', digitalSignatureApprovalStatus: 'approved' },
      })
    )
    expect(api.fieldProps('approvalStatus')).toEqual({
      text: 'pending',
      color: 'var(--secondary-orange)',
    })
    expect(api.fieldProps('digitalSignatureApprovalStatus').color).toBe('var(--secondary-green)')
  })

  it('keeps the vendor row read-only and formatted as "<code>: <name>"', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps({ resource: { vendorId: 3 } }))
    const rendered = api.fieldComponent('vendorId').call(null, api.fieldProps('vendorId'))
    expect(rendered.props.disabled).toBe(true)
    expect(rendered.children.trigger({ currentItem: { name: 'VCAT-3', text: 'Dell' } })).toBe(
      'VCAT-3: Dell'
    )
  })
})

describe('usePurchaseFields — editability', () => {
  it('lets invoice/payment be edited only while the order is in flight', () => {
    findStatusFromId.mockReturnValue({ systemName: 'Ordered' })
    let api = makeApi(makeProps({ resource: { statusId: 1 } }))
    expect(api.fieldProps('invoiceReceived').disabled).toBe(false)
    expect(api.fieldProps('paymentStatus').disabled).toBe(false)

    findStatusFromId.mockReturnValue({ systemName: 'Generated' })
    api = makeApi(makeProps({ resource: { statusId: 1 } }))
    expect(api.fieldProps('invoiceReceived').disabled).toBe(true)
    expect(api.fieldProps('paymentStatus').disabled).toBe(true)
  })

  it('never lets invoice/payment be edited on a disabled purchase', () => {
    findStatusFromId.mockReturnValue({ systemName: 'Received' })
    const api = makeApi(makeProps({ resource: { statusId: 1 }, disabled: true }))
    expect(api.fieldProps('invoiceReceived').disabled).toBe(true)
  })

  it('clears invoiceReceived with an explicit null so the patch actually unsets it', () => {
    findStatusFromId.mockReturnValue({ systemName: 'Ordered' })
    const emit = vi.fn()
    const api = makeApi(makeProps({ resource: {} }), { emit })
    api.fieldProps('invoiceReceived')['onUpdate:modelValue'](undefined)
    expect(emit).toHaveBeenCalledWith('update:model-value', { invoiceReceived: null })
  })

  it('emits a patch for each editable field', () => {
    findStatusFromId.mockReturnValue({})
    const emit = vi.fn()
    const api = makeApi(makeProps(), { emit })
    api.fieldProps('costCenter')['onUpdate:modelValue']('Procurement')
    api.fieldProps('tags')['onUpdate:modelValue'](['a'])
    api.fieldProps('technicianId')['onUpdate:modelValue'](9)
    api.fieldProps('glCode')['onUpdate:modelValue']('GL-1')
    expect(emit.mock.calls.map((c) => c[1])).toEqual([
      { costCenter: 'Procurement' },
      { tags: ['a'] },
      { technicianId: 9 },
      { glCode: 'GL-1' },
    ])
  })

  it('disables every editable field when the purchase is closed or cancelled', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps({ disabled: true }))
    expect(api.fieldProps('costCenter').disabled).toBe(true)
    expect(api.fieldProps('tags').disabled).toBe(true)
    expect(api.fieldProps('technicianId').disabled).toBe(true)
    expect(api.fieldProps('glCode').disabled).toBe(true)
  })
})

describe('usePurchaseFields — search and pinning', () => {
  it('filters by field label', () => {
    findStatusFromId.mockReturnValue({})
    const searchQuery = ref('order')
    const api = makeApi(makeProps(), { searchQuery })
    expect(api.unpinnedFieldKeys.value).toEqual(['orderNumber', 'orderedDate'])
  })

  it('splits pinned keys out of the unpinned list', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps(), { isPinned: (k) => k === 'orderNumber' })
    expect(api.pinnedFieldKeys.value).toEqual(['orderNumber'])
    expect(api.unpinnedFieldKeys.value).not.toContain('orderNumber')
  })
})

describe('usePurchaseFields — sections and filter', () => {
  it('groups every visible unpinned field into key / more / system, none lost', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps())
    const sections = api.unpinnedFieldKeysBySection.value
    expect(sections.key).toEqual([
      'status',
      'orderNumber',
      'totalCost',
      'costCenter',
      'requiredByTime',
      'orderedDate',
      'tags',
    ])
    expect(sections.more[0]).toBe('technicianId')
    expect(sections.system).toContain('createdBy')
    const all = [...sections.key, ...sections.more, ...sections.system]
    expect(all.sort()).toEqual([...api.unpinnedFieldKeys.value].sort())
  })

  it('drops a pinned field from its section', () => {
    findStatusFromId.mockReturnValue({})
    const api = makeApi(makeProps(), { isPinned: (k) => k === 'status' })
    expect(api.unpinnedFieldKeysBySection.value.key).not.toContain('status')
    expect(api.pinnedFieldKeys.value).toEqual(['status'])
  })

  it('"empty" keeps only unset fields and "filled" only set ones, reading the record', () => {
    findStatusFromId.mockReturnValue({})
    const props = makeProps({ resource: { orderNumber: 'PO-9', tags: [], totalCost: 0 } })
    const empty = makeApi(props, { fieldFilter: ref('empty') })
    expect(empty.isVisible('orderNumber')).toBe(false)
    expect(empty.isVisible('tags')).toBe(true)
    // A zero cost is "not set" for a purchase order.
    expect(empty.isVisible('totalCost')).toBe(true)
    const filled = makeApi(props, { fieldFilter: ref('filled') })
    expect(filled.isVisible('orderNumber')).toBe(true)
    expect(filled.isVisible('tags')).toBe(false)
  })

  it('search narrows within a filter rather than replacing it', () => {
    findStatusFromId.mockReturnValue({})
    const props = makeProps({ resource: { orderNumber: 'PO-9' } })
    const api = makeApi(props, { searchQuery: ref('order'), fieldFilter: ref('empty') })
    expect(api.unpinnedFieldKeysBySection.value.key).toEqual(['orderedDate'])
  })
})
