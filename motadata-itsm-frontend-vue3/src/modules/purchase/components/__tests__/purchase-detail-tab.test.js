import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '5' }, query: {}, meta: {}, name: 'purchase.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] }, preferences: { value: {} } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: { value: {} } }),
}))

vi.mock('../../components/address-fields.vue', () => ({
  default: { name: 'PurchaseAddressFields', template: '<div />', props: ['address'] },
}))

vi.mock('../../components/form-components/order-item-section.vue', () => ({
  default: {
    name: 'OrderItemSection',
    template: '<div />',
    props: ['modelValue', 'disabled', 'customFormFields', 'vendorId', 'hiddenColumns'],
  },
}))

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

vi.mock('../../helpers/utils', () => ({
  calculateTotal: vi.fn((resource) => ({ ...resource, totalCost: 100 })),
}))

import PurchaseDetailTab from '../../components/purchase-detail-tab.vue'

describe('PurchaseDetailTab', () => {
  const defaultProps = {
    moduleName: 'purchase',
    resource: {
      id: 1,
      name: 'PO-001',
      vendorId: 42,
      shippingAddress: { line1: '123 Main St', city: 'Springfield' },
      billingAddress: { line1: '456 Elm St', city: 'Shelbyville' },
      terms: 'Net 30',
      signingAuthorities: [{ guid: 'g1', signingPlace: 'City A', signingAuthority: 'Manager A' }],
      orderItems: [],
      fieldValueDetails: {},
    },
    priceCustomFields: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // Real MRow/MCol so the address cards, which sit inside them, are reachable.
  const mountComponent = (props = {}) => {
    return shallowMount(PurchaseDetailTab, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          DetailCard: {
            name: 'DetailCard',
            template: '<div><slot /></div>',
            props: ['title'],
          },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes disabled prop to OrderItemSection', () => {
    const wrapper = mountComponent()
    const orderItemSection = wrapper.findComponent({ name: 'OrderItemSection' })
    expect(orderItemSection.exists()).toBe(true)
    // OrderItemSection is always rendered as disabled (read-only detail tab)
    expect(orderItemSection.attributes('disabled')).toBeDefined()
  })

  it('passes vendorId from resource to OrderItemSection', () => {
    const wrapper = mountComponent()
    const orderItemSection = wrapper.findComponent({ name: 'OrderItemSection' })
    expect(orderItemSection.props('vendorId')).toBe(42)
  })

  // Card titles are DetailCard props now, not raw text in this template.
  it('titles the address cards shipping and billing', () => {
    const wrapper = mountComponent()
    const titles = wrapper.findAllComponents({ name: 'DetailCard' }).map((c) => c.props('title'))
    expect(titles).toContain('shipping_address')
    expect(titles).toContain('billing_address')
  })

  it('renders shipping then billing through the read-only address block', () => {
    const wrapper = mountComponent()
    const blocks = wrapper.findAllComponents({ name: 'AddressFields' })
    expect(blocks).toHaveLength(2)
    expect(blocks[0].props('address')).toEqual(defaultProps.resource.shippingAddress)
    expect(blocks[1].props('address')).toEqual(defaultProps.resource.billingAddress)
  })

  it('lists each signing authority as an initials chip', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.signingAuthorities).toHaveLength(1)
    expect(wrapper.vm.initials('Manager A')).toBe('MA')
  })

  it('drops signing authorities without a name and falls back to a dash', () => {
    const wrapper = mountComponent({
      resource: {
        ...defaultProps.resource,
        signingAuthorities: [{ guid: 'g1', signingPlace: 'City A', signingAuthority: '' }],
      },
    })
    expect(wrapper.vm.signingAuthorities).toHaveLength(0)
  })

  it('splits the terms into one chip per line', () => {
    const wrapper = mountComponent({
      resource: { ...defaultProps.resource, terms: 'Net 30\n\nDelivery in 7 days ' },
    })
    expect(wrapper.vm.termLines).toEqual(['Net 30', 'Delivery in 7 days'])
  })

  it('availablePriceField filters out hidden fields without value', () => {
    const wrapper = mountComponent({
      priceCustomFields: [
        { id: 1, hidden: false, attributes: {} },
        { id: 2, hidden: true, attributes: {} },
        { id: 3, hidden: true, attributes: {} },
      ],
      resource: {
        ...defaultProps.resource,
        fieldValueDetails: { 2: 'someValue' },
      },
    })
    // hidden field 2 has a value, hidden field 3 does not
    expect(wrapper.vm.availablePriceField).toHaveLength(2)
  })

  it('accepts resource without signingAuthorities prop gracefully', () => {
    const wrapper = mountComponent({
      resource: { ...defaultProps.resource, signingAuthorities: undefined },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
