import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k, count) => (count === undefined ? k : `${k}:${count}`),
  }),
}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount, _c, mode) =>
      mode === 'code' ? `${Number(amount).toFixed(2)} INR` : Number(amount).toFixed(2),
  }),
}))

const getInvoicesApi = vi.fn()
const getPaymentApi = vi.fn()
vi.mock('@/modules/purchase/invoice-api', () => ({
  getInvoicesApi: (...a) => getInvoicesApi(...a),
}))
vi.mock('@/modules/purchase/payment-api', () => ({
  getPaymentApi: (...a) => getPaymentApi(...a),
}))
vi.mock('@components/overview/overview-layout.vue', () => ({
  default: {
    name: 'OverviewLayout',
    props: ['sections'],
    emits: ['navigate'],
    template: '<div class="overview-layout" />',
  },
}))

import PurchaseOverview from '@/modules/purchase/components/overview/purchase-overview.vue'

const RESOURCE = {
  id: 1,
  description: 'SSD expansion',
  currencyId: 4,
  itemList: [{ id: 1 }, { id: 2 }, { id: 3 }],
  totalCost: 46414,
  totalInvoiceAmount: 42605.6,
  totalPaymentAmount: 22000,
  vendorId: 12,
}

async function mountOverview(props = {}) {
  const wrapper = mount(PurchaseOverview, {
    props: {
      resourceId: 1,
      moduleName: 'purchase',
      resource: RESOURCE,
      visibleTabIds: ['overview', 'purchase_detail', 'relation', 'settlements'],
      relationCountByModule: { request: 6, asset_hardware: 1 },
      vendorName: 'VCAT-12: Hitachi Vantara',
      ...props,
    },
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        FlotoOverviewSkeleton: true,
      },
    },
  })
  await flushPromises()
  return wrapper
}

const sectionsOf = (wrapper) => wrapper.findComponent({ name: 'OverviewLayout' }).props('sections')
const cardsOf = (wrapper) => sectionsOf(wrapper).find((s) => s.type === 'stats').cards

beforeEach(() => {
  getInvoicesApi.mockReset().mockResolvedValue({ items: [], total: 2 })
  getPaymentApi.mockReset().mockResolvedValue({ items: [], total: 1 })
})

describe('PurchaseOverview', () => {
  // The description leads the detail page above the tabs (DetailDescription).
  it('leads with the six counters, not the description', async () => {
    const wrapper = await mountOverview()
    expect(sectionsOf(wrapper)[0]).toMatchObject({ type: 'stats' })
    expect(cardsOf(wrapper).map((c) => c.id)).toEqual([
      'items',
      'total',
      'invoiced',
      'paid',
      'outstanding',
      'vendor',
    ])
  })

  it('splits money into a number and the currency code as its unit', async () => {
    const by = Object.fromEntries(cardsOf(await mountOverview()).map((c) => [c.id, c]))
    expect(by.total).toMatchObject({ value: '46414.00', unit: 'INR' })
    expect(by.items.value).toBe(3)
    // Outstanding is what is still unpaid, never negative.
    expect(by.outstanding).toMatchObject({ value: '24414.00', unit: 'INR', tone: 'orange' })
  })

  it('counts invoices and payments for the hints and takes the vendor name as given', async () => {
    const by = Object.fromEntries(cardsOf(await mountOverview()).map((c) => [c.id, c]))
    expect(by.invoiced.hint).toBe('invoices_billed:2')
    expect(by.paid.hint).toBe('payments_made:1')
    // Resolved once in detail.vue, so the card never fetches it itself.
    expect(by.vendor.value).toBe('VCAT-12: Hitachi Vantara')
  })

  it('skips the settlement counts when that tab is not available', async () => {
    await mountOverview({ visibleTabIds: ['overview'] })
    expect(getInvoicesApi).not.toHaveBeenCalled()
    expect(getPaymentApi).not.toHaveBeenCalled()
  })

  it('links related-record chips to the Relations tab only when it is open', async () => {
    const open = sectionsOf(await mountOverview()).find((s) => s.id === 'related')
    expect(open.chips.map((c) => c.id)).toEqual(['request', 'asset_hardware'])
    expect(open.chips[0].tab).toBe('relation')
    const closed = sectionsOf(await mountOverview({ visibleTabIds: ['overview'] })).find(
      (s) => s.id === 'related'
    )
    expect(closed.chips[0].tab).toBeUndefined()
  })

  it('forwards a navigate from the layout as navigate-tab, gated on visibility', async () => {
    const wrapper = await mountOverview()
    const layout = wrapper.findComponent({ name: 'OverviewLayout' })
    layout.vm.$emit('navigate', 'settlements')
    layout.vm.$emit('navigate', 'signature')
    expect(wrapper.emitted('navigate-tab')).toEqual([['settlements']])
  })
})
