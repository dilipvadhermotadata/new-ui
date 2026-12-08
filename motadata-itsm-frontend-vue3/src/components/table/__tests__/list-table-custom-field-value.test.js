import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn((arr) => (Array.isArray(arr) ? arr.flat(Infinity) : [])),
}))

const formatCurrency = vi.fn(
  (amount, currencyId, mode) => `${amount}${mode === 'code' ? ` [${currencyId}]` : ''}`
)
vi.mock('@composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency }),
}))

const fetchCurrency = vi.fn()
const fetchAllCurrency = vi.fn()
vi.mock('@/state/currency/helpers', () => ({
  useCurrencyMethods: () => ({ fetchCurrency, fetchAllCurrency }),
}))

vi.mock('@modules/form/components/fields/custom-as-system.vue', () => ({
  default: {
    name: 'CustomAsSystemPicker',
    props: [
      'modelValue',
      'moduleName',
      'disabled',
      'textOnly',
      'asInput',
      'fieldReferenceType',
      'placeholder',
    ],
    template: '<span class="custom-system-picker">{{ modelValue }}</span>',
  },
}))

import ListTableCustomFieldValue from '../list-table-custom-field-value.vue'

describe('ListTableCustomFieldValue', () => {
  it('renders without errors', () => {
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column: { key: 'subject', fieldType: 'text' },
        item: { id: 1, subject: 'Test Subject' },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders plain value for regular text field', () => {
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column: { key: 'subject', fieldType: 'text' },
        item: { id: 1, subject: 'Test Subject' },
      },
    })
    expect(wrapper.text()).toContain('Test Subject')
  })

  it('renders formatted datetime for datetime fields', () => {
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column: { key: 'createdAt', fieldType: 'datetime' },
        item: { id: 1, createdAt: 1700000000 },
      },
    })
    expect(wrapper.text()).toContain('dt:1700000000')
  })

  it('getDependentFieldValue looks up in flattened tree', () => {
    const column = {
      key: 'categoryId',
      fieldType: 'dependent',
      tree: [{ id: 5, name: 'Category A' }],
    }
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column,
        item: { id: 1, categoryId: 5 },
      },
    })
    const state = wrapper.vm.$.setupState
    const result = state.getDependentFieldValue(column)
    expect(result).toBe('Category A')
  })

  it('getDependentFieldValue returns undefined when item not found', () => {
    const column = {
      key: 'categoryId',
      fieldType: 'dependent',
      tree: [{ id: 5, name: 'Category A' }],
    }
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column,
        item: { id: 1, categoryId: 999 },
      },
    })
    const state = wrapper.vm.$.setupState
    const result = state.getDependentFieldValue(column)
    expect(result).toBeUndefined()
  })

  it('renders CustomAsSystemPicker for system_field dependent', () => {
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column: {
          key: 'locationId',
          fieldType: 'dependent',
          field: { fieldResolutionType: 'system_field', fieldReferenceType: 'location' },
        },
        item: { id: 1, locationId: 3 },
      },
    })
    expect(wrapper.find('.custom-system-picker').exists()).toBe(true)
  })

  describe('a currency custom field', () => {
    const mountCurrencyCell = () =>
      mount(ListTableCustomFieldValue, {
        props: {
          moduleName: 'request',
          column: { key: 'cf_328', fieldType: 'currency', field: { currencyId: 26 } },
          item: { id: 1, cf_328: 2 },
        },
      })

    it('asks for the code, so the column is not a set of bare numbers', () => {
      const wrapper = mountCurrencyCell()
      expect(formatCurrency).toHaveBeenCalledWith(2, 26, 'code')
      expect(wrapper.text()).toContain('2 [26]')
    })

    it('loads the catalogue itself — nothing else on a list page does', () => {
      mountCurrencyCell()
      expect(fetchCurrency).toHaveBeenCalled()
      // The field's currency may never have been enabled, which only the full list covers.
      expect(fetchAllCurrency).toHaveBeenCalled()
    })

    // `formatCurrency` renders a blank amount as `NaN` or a bare code, never as an empty
    // string, so the blank has to be caught before it is called.
    it.each([
      ['undefined', undefined],
      ['null', null],
      ['an empty string', ''],
    ])('renders --- for %s rather than NaN', (_label, amount) => {
      vi.clearAllMocks()
      const wrapper = mount(ListTableCustomFieldValue, {
        props: {
          moduleName: 'request',
          column: { key: 'cf_328', fieldType: 'currency', field: { currencyId: 26 } },
          item: { id: 1, cf_328: amount },
        },
      })
      expect(wrapper.text()).toBe('---')
      expect(formatCurrency).not.toHaveBeenCalled()
    })

    it('still formats a zero amount — 0 is a real value, not a blank', () => {
      vi.clearAllMocks()
      const wrapper = mount(ListTableCustomFieldValue, {
        props: {
          moduleName: 'request',
          column: { key: 'cf_328', fieldType: 'currency', field: { currencyId: 26 } },
          item: { id: 1, cf_328: 0 },
        },
      })
      expect(formatCurrency).toHaveBeenCalledWith(0, 26, 'code')
      expect(wrapper.text()).toContain('0 [26]')
    })

    it('leaves the currency lists alone for every other column type', () => {
      vi.clearAllMocks()
      mount(ListTableCustomFieldValue, {
        props: {
          moduleName: 'request',
          column: { key: 'subject', fieldType: 'text' },
          item: { id: 1, subject: 'Test' },
        },
      })
      expect(fetchAllCurrency).not.toHaveBeenCalled()
    })
  })

  describe('a url custom field', () => {
    const mountUrlCell = (value) =>
      mount(ListTableCustomFieldValue, {
        props: {
          moduleName: 'request',
          column: { key: 'cf_400', fieldType: 'url' },
          item: { id: 1, cf_400: value },
        },
      })

    it('renders an http value as a link that opens in a new tab', () => {
      const link = mountUrlCell('https://acme.com').find('a')
      expect(link.attributes('href')).toBe('https://acme.com')
      expect(link.attributes('target')).toBe('_blank')
      expect(link.attributes('rel')).toBe('noopener noreferrer')
    })

    it('links a scheme-less value at the address it would be stored under', () => {
      expect(mountUrlCell('acme.com').find('a').attributes('href')).toBe('https://acme.com')
    })

    // An empty href resolves to the list page itself, so a value that cannot safely become
    // one has to stay text rather than render a link that silently reloads the page.
    it.each([
      ['a javascript: value', 'javascript:alert(1)'],
      ['a mailto: value', 'mailto:someone@acme.com'],
    ])('renders %s as text, not as a link', (_label, value) => {
      const wrapper = mountUrlCell(value)
      expect(wrapper.find('a').exists()).toBe(false)
      expect(wrapper.text()).toContain(value)
    })

    it('renders --- for a blank value', () => {
      expect(mountUrlCell('').text()).toBe('---')
    })
  })

  it('renders CustomAsSystemPicker for system_field dropdown', () => {
    const wrapper = mount(ListTableCustomFieldValue, {
      props: {
        moduleName: 'request',
        column: {
          key: 'statusId',
          fieldType: 'dropdown',
          field: { fieldResolutionType: 'system_field', fieldReferenceType: 'status' },
        },
        item: { id: 1, statusId: 2 },
      },
    })
    expect(wrapper.find('.custom-system-picker').exists()).toBe(true)
  })
})
