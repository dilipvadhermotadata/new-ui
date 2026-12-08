import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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

const getChildContractsApi = vi.fn()
vi.mock('@/modules/contracts/contracts-api', () => ({
  getChildContractsApi: (...a) => getChildContractsApi(...a),
}))
vi.mock('@components/overview/overview-layout.vue', () => ({
  default: {
    name: 'OverviewLayout',
    props: ['sections'],
    emits: ['navigate'],
    template: '<div class="overview-layout" />',
  },
}))

import ContractOverview from '@/modules/contracts/components/overview/contract-overview.vue'

const DAY = 86400000
const NOW = new Date('2026-09-21T10:00:00Z').getTime()

const RESOURCE = {
  id: 1,
  description: 'Annual switch maintenance',
  currencyId: 4,
  maintainceCost: 500000,
  activationEndTime: NOW + 20 * DAY,
}

async function mountOverview(props = {}) {
  const wrapper = mount(ContractOverview, {
    props: {
      resourceId: 1,
      moduleName: 'contract',
      resource: RESOURCE,
      visibleTabIds: ['overview', 'relation', 'renewal', 'child_contract'],
      vendorName: 'VEN-61: Cisco Systems',
      contractTypeName: 'Annual',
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
const cardsById = async (props) =>
  Object.fromEntries(cardsOf(await mountOverview(props)).map((c) => [c.id, c]))

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  getChildContractsApi.mockReset().mockResolvedValue({ items: [], total: 2 })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('ContractOverview', () => {
  // The description leads the detail page above the tabs (DetailDescription).
  it('leads with the five prototype counters, not the description', async () => {
    const wrapper = await mountOverview()
    expect(sectionsOf(wrapper)[0]).toMatchObject({ type: 'stats' })
    expect(cardsOf(wrapper).map((c) => c.id)).toEqual([
      'contractType',
      'cost',
      'vendor',
      'expires',
      'childContracts',
    ])
  })

  it('takes the type and vendor names as given and splits the cost from its currency code', async () => {
    const by = await cardsById()
    expect(by.contractType.value).toBe('Annual')
    expect(by.vendor.value).toBe('VEN-61: Cisco Systems')
    expect(by.cost).toMatchObject({ value: '500000.00', unit: 'INR' })
  })

  it('counts down to the end date and reads "expired" past it', async () => {
    const live = await cardsById()
    expect(live.expires).toMatchObject({ value: 20, unit: 'days:20', tone: 'warning' })
    const expired = await cardsById({ resource: { ...RESOURCE, activationEndTime: NOW - DAY } })
    expect(expired.expires).toMatchObject({ value: 'expired', unit: '', tone: 'error' })
    const unset = await cardsById({ resource: { ...RESOURCE, activationEndTime: undefined } })
    expect(unset.expires.value).toBe('---')
  })

  it('counts the child contracts with one probe request', async () => {
    const by = await cardsById()
    expect(getChildContractsApi).toHaveBeenCalledWith(1, 1, 0)
    expect(by.childContracts.value).toBe(2)
  })

  it('forwards a navigate from the layout as navigate-tab, gated on visibility', async () => {
    const wrapper = await mountOverview()
    const layout = wrapper.findComponent({ name: 'OverviewLayout' })
    layout.vm.$emit('navigate', 'renewal')
    layout.vm.$emit('navigate', 'signature')
    expect(wrapper.emitted('navigate-tab')).toEqual([['renewal']])
  })
})
