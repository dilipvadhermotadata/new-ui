import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount, _c, mode) => `${Number(amount).toFixed(2)}:${mode}`,
  }),
}))

const findStatusFromId = vi.fn()
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId }),
}))

const technicianOptions = { value: [{ id: 9, name: 'Sarah Johnson' }] }
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions }),
}))

vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: { name: 'DetailMetaRow', template: '<div />', props: ['entries'] },
}))

import PrimaryRowV2 from '@/modules/purchase/components/detail/primary-row-v2.vue'

async function entriesFor(resource, extraProps = {}) {
  findStatusFromId.mockReturnValue(resource.__status ?? {})
  const wrapper = mount(PrimaryRowV2, {
    props: { resource, moduleName: 'purchase', ...extraProps },
  })
  await flushPromises()
  return wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
}

describe('PurchasePrimaryRowV2', () => {
  it('always shows the six primary entries in prototype order', async () => {
    const entries = await entriesFor({})
    expect(entries.map((e) => e.key)).toEqual([
      'createdAt',
      'status',
      'totalCost',
      'costCenter',
      'vendor',
      'owner',
    ])
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.createdAt).toBe('---')
    expect(by.costCenter).toBe('---')
    expect(by.vendor).toBe('---')
    // An unset owner reads as Unassigned, not as an empty dash.
    expect(by.owner).toBe('unassigned')
  })

  it('takes the status text and color from the status store', async () => {
    const entries = await entriesFor({ __status: { text: 'Closed', color: '#333' }, statusId: 2 })
    const status = entries.find((e) => e.key === 'status')
    expect(status.value).toBe('Closed')
    expect(status.color).toBe('#333')
  })

  it('formats the cost with the currency code and the created date through the filter', async () => {
    const entries = await entriesFor({ totalCost: 42, createdAt: 111 })
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.totalCost).toBe('42.00:code')
    expect(by.createdAt).toBe('dt:111')
  })

  // Cost center and vendor are resolved once in detail.vue and handed down; only
  // the owner is looked up here, off the technician store.
  it('shows the cost center and vendor names given to it, and resolves the owner id', async () => {
    const entries = await entriesFor(
      { technicianId: 9 },
      { costCenterName: 'Procurement', vendorName: 'VCAT-12: Hitachi Vantara' }
    )
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.costCenter).toBe('Procurement')
    expect(by.vendor).toBe('VCAT-12: Hitachi Vantara')
    expect(by.owner).toBe('Sarah Johnson')
  })

  it('carries the outstanding approval count, never a settled approval status', async () => {
    // A decided approval adds nothing the Approvals tab does not already say.
    const settled = await entriesFor({ approvalStatus: 'approved' })
    expect(settled.map((e) => e.key)).not.toContain('approvals')
    expect(settled.map((e) => e.key)).not.toContain('approvalStatus')

    const entries = await entriesFor({ approvalStatus: 'pending' }, { pendingApprovalCount: 2 })
    const approvals = entries.find((e) => e.key === 'approvals')
    expect(approvals.value).toBe('count_pending')
    expect(approvals.color).toBe('var(--secondary-orange)')
  })

  it('appends the signature chip only once that workflow has run', async () => {
    expect((await entriesFor({})).map((e) => e.key)).not.toContain('digitalSignatureApprovalStatus')
    const entries = await entriesFor({ digitalSignatureApprovalStatus: 'approved' })
    const by = Object.fromEntries(entries.map((e) => [e.key, e]))
    expect(by.digitalSignatureApprovalStatus.color).toBe('var(--secondary-green)')
  })
})
