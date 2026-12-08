import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: {
    name: 'DetailMetaRow',
    props: ['entries'],
    template:
      '<div><span v-for="e in entries" :key="e.key" :data-key="e.key"><slot name="entry-icon" :entry="e" /></span></div>',
  },
}))

import PrimaryRowV2 from '@/modules/software-license/components/detail/primary-row-v2.vue'

function mountRow(resource, extraProps = {}) {
  return mount(PrimaryRowV2, {
    props: { resource, moduleName: 'software_license', ...extraProps },
    global: {
      stubs: {
        FlotoUserDrawer: {
          name: 'FlotoUserDrawer',
          props: ['userId'],
          template: '<i class="user" />',
        },
        FlotoDot: { name: 'FlotoDot', template: '<i class="dot" />' },
      },
    },
  })
}
const entriesOf = (wrapper) => wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')

describe('SoftwareLicensePrimaryRowV2', () => {
  it('shows the four prototype entries in order', () => {
    const entries = entriesOf(mountRow({}))
    expect(entries.map((e) => e.key)).toEqual([
      'createdBy',
      'product',
      'licenseType',
      'utilization',
    ])
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.createdBy).toBe('---')
    expect(by.product).toBe('---')
    expect(by.licenseType).toBe('---')
    expect(by.utilization).toBe('---')
  })

  it('renders the creator through the avatar slot with the date trailing it', () => {
    const wrapper = mountRow({ createdBy: 7, createdAt: 111 })
    const created = entriesOf(wrapper).find((e) => e.key === 'createdBy')
    expect(created.value).toBeUndefined()
    expect(created.suffix).toBe('dt:111')
    expect(wrapper.find('[data-key="createdBy"] .user').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
  })

  // Both names are resolved once in detail.vue and handed down.
  it('shows the product and license type names given to it', () => {
    const by = Object.fromEntries(
      entriesOf(mountRow({}, { productName: 'AutoCAD LT', licenseTypeName: 'Single Machine' })).map(
        (e) => [e.key, e.value]
      )
    )
    expect(by.product).toBe('AutoCAD LT')
    expect(by.licenseType).toBe('Single Machine')
  })

  it('colours the utilization percent by its state', () => {
    const healthy = entriesOf(mountRow({ purchaseCount: 40, allocationCount: 32 })).at(-1)
    expect(healthy.value).toBe('80%')
    expect(healthy.valueStyle).toEqual({ color: 'var(--secondary-green)' })
    const over = entriesOf(mountRow({ purchaseCount: 10, allocationCount: 12 })).at(-1)
    expect(over.valueStyle).toEqual({ color: 'var(--secondary-red)' })
  })

  it('adds a License Expiry entry only when expiry is within 30 days or past', () => {
    const DAY = 24 * 60 * 60 * 1000
    expect(
      entriesOf(mountRow({ expiryDate: Date.now() + 60 * DAY })).map((e) => e.key)
    ).not.toContain('licenseExpiry')
    const soon = entriesOf(mountRow({ expiryDate: Date.now() + 18 * DAY })).at(-1)
    expect(soon.key).toBe('licenseExpiry')
    expect(soon.value).toBe('count_days')
    expect(soon.color).toBe('var(--secondary-orange)')
    const past = entriesOf(mountRow({ expiryDate: Date.now() - 3 * DAY })).at(-1)
    expect(past.value).toBe('expired')
    expect(past.valueStyle).toEqual({ color: 'var(--secondary-red)' })
  })
})
