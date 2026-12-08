import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: vi.fn((v) => String(v)) }),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))

vi.mock('../invoice-form.vue', () => ({
  default: { name: 'InvoiceForm', template: '<div class="stub-InvoiceForm" />' },
}))

const mockGetInvoicesApi = vi.fn(() => Promise.resolve({ items: [], total: 0 }))
vi.mock('../../../invoice-api', () => ({
  getInvoicesApi: (...args) => mockGetInvoicesApi(...args),
  deleteInvoiceApi: vi.fn(() => Promise.resolve({})),
  updateInvoiceApi: vi.fn(() => Promise.resolve({})),
  createInvoiceApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import InvoiceContainer from '../invoice-container.vue'

describe('settlement-tab/invoice-container.vue', () => {
  const baseProps = { resourceId: 1, resource: { currencyId: 1 }, searchable: true }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(InvoiceContainer, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('wires the search MInput to refreshList via @enterKey, not @update', () => {
    const wrapper = shallowMountWithPlugins(InvoiceContainer, {
      props: baseProps,
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div><slot name="add-controls" :create="() => {}" :refresh-list="() => {}" /></div>',
          },
        },
      },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
    expect(Object.keys(input.vm.$attrs)).not.toContain('onUpdate')
    expect(input.vm.$attrs).toHaveProperty('onEnterKey')
  })

  it('regression: getInvoices sends the current searchTerm as the name filter', async () => {
    const wrapper = shallowMountWithPlugins(InvoiceContainer, { props: baseProps })
    wrapper.vm.$.setupState.searchTerm = 'INV-1'
    await wrapper.vm.$nextTick()

    await wrapper.vm.$.setupState.getInvoices(10, 0)

    expect(mockGetInvoicesApi).toHaveBeenCalledWith(1, { name: 'INV-1' }, 10, 0)
  })

  it('default fetch sends an empty name filter when no search term is set', async () => {
    const wrapper = shallowMountWithPlugins(InvoiceContainer, { props: baseProps })
    await wrapper.vm.$.setupState.getInvoices(10, 0)

    expect(mockGetInvoicesApi).toHaveBeenCalledWith(1, { name: '' }, 10, 0)
  })
})
