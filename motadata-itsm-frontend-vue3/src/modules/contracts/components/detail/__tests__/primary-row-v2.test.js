import { describe, it, expect, vi } from 'vitest'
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

const technicianOptions = { value: [{ id: 9, name: 'Sarah Johnson' }] }
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions }),
}))

vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: { name: 'DetailMetaRow', template: '<div />', props: ['entries'] },
}))

import PrimaryRowV2 from '@/modules/contracts/components/detail/primary-row-v2.vue'

async function entriesFor(resource, extraProps = {}) {
  const wrapper = mount(PrimaryRowV2, {
    props: { resource, moduleName: 'contract', ...extraProps },
  })
  await flushPromises()
  return wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
}

describe('ContractPrimaryRowV2', () => {
  it('always shows the six primary entries in prototype order', async () => {
    const entries = await entriesFor({})
    expect(entries.map((e) => e.key)).toEqual([
      'createdAt',
      'status',
      'vendor',
      'maintainceCost',
      'contractType',
      'owner',
    ])
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.createdAt).toBe('---')
    expect(by.status).toBe('---')
    expect(by.vendor).toBe('---')
    expect(by.contractType).toBe('---')
    // An unset owner reads as Unassigned, not as an empty dash.
    expect(by.owner).toBe('unassigned')
  })

  it('colours the status from the shared contract status map', async () => {
    const entries = await entriesFor({ contractStatus: 'not_started' })
    const status = entries.find((e) => e.key === 'status')
    expect(status.value).toBe('not_started')
    expect(status.color).toBe('var(--secondary-orange)')
  })

  it('formats the cost with the currency code and the created date through the filter', async () => {
    const entries = await entriesFor({ maintainceCost: 42, createdAt: 111 })
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.maintainceCost).toBe('42.00:code')
    expect(by.createdAt).toBe('dt:111')
  })

  // Vendor and type names are resolved once in detail.vue and handed down; only
  // the owner is looked up here, off the technician store.
  it('shows the vendor and type names given to it, and resolves the owner id', async () => {
    const entries = await entriesFor(
      { technicianId: 9 },
      { vendorName: 'VCAT-12: Hitachi Vantara', contractTypeName: 'Warranty' }
    )
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.vendor).toBe('VCAT-12: Hitachi Vantara')
    expect(by.contractType).toBe('Warranty')
    expect(by.owner).toBe('Sarah Johnson')
  })

  it('appends the signature chip only once that workflow has run', async () => {
    expect((await entriesFor({})).map((e) => e.key)).not.toContain('digitalSignatureApprovalStatus')
    const entries = await entriesFor({ digitalSignatureApprovalStatus: 'approved' })
    const chip = entries.find((e) => e.key === 'digitalSignatureApprovalStatus')
    expect(chip.color).toBe('var(--secondary-green)')
  })
})
