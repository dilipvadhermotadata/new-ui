import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (val) => String(val) }),
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ enabledCurrency: { value: [] } }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn().mockReturnValue('test-guid'),
}))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) => fields),
}))

vi.mock('../../../helpers/utils', () => ({
  getTotalAmount: vi.fn((price, qty, tax) => price * qty),
  priceChecker: vi.fn((val) => val),
  qtyChecker: vi.fn((val) => val),
}))

vi.mock('../../form-components/purchase-item-drawer.vue', () => ({
  default: {
    name: 'PurchaseItemDrawer',
    template: '<div />',
    props: ['vendorId', 'currencyId', 'defaultSelected', 'allowedMaxItem'],
  },
}))

vi.mock('../../form-components/purchase-item-row.vue', () => ({
  default: {
    name: 'PurchaseItemRow',
    template: '<tr />',
    props: ['item', 'itemIndex', 'disabled', 'hiddenColumns'],
  },
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: {
    name: 'CurrencyPicker',
    template: '<span />',
    props: ['modelValue', 'disabled', 'textOnly'],
  },
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    template:
      '<div><slot name="default" :item="{ guid: \'stub-guid\' }" :index="0" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue', 'canAdd'],
  },
}))

import OrderItemSection from '../../form-components/order-item-section.vue'

describe('OrderItemSection', () => {
  const defaultModelValue = {
    currencyId: 1,
    itemList: [],
    discount: 0,
    shippingCost: 0,
    fieldValueDetails: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // setup.js sets renderStubDefaultSlot, so an auto-stubbed MultipleFormItem
  // renders the row slot with no props and the template dies on item.guid.
  // This stub supplies the row and the totals slot the component expects.
  const listStub = {
    name: 'MultipleFormItem',
    props: ['modelValue', 'canAdd'],
    template: `<div>
      <slot :item="{ guid: 'g1' }" :index="0" :remove="() => {}" :update="() => {}" />
      <slot name="additional-rows" />
    </div>`,
  }

  const mountComponent = (props = {}) => {
    return shallowMount(OrderItemSection, {
      props: {
        modelValue: { ...defaultModelValue },
        hiddenColumns: ['receivedQuantity'],
        ...props,
      },
      global: { stubs: { MultipleFormItem: listStub } },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns includes sr_no and product_name always', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const names = state.tableColumns.map((c) => c.name)
    expect(names[0]).toBe('sr_no')
    expect(names[1]).toBe('product_name')
  })

  it('tableColumns excludes partNumber when in hiddenColumns', () => {
    const wrapper = mountComponent({ hiddenColumns: ['partNumber'] })
    const state = wrapper.vm.$.setupState
    const names = state.tableColumns.map((c) => c.name)
    expect(names).not.toContain('part_number')
  })

  it('tableColumns includes action column when not disabled', () => {
    const wrapper = mountComponent({ disabled: false })
    const state = wrapper.vm.$.setupState
    const names = state.tableColumns.map((c) => c.name)
    expect(names).toContain('action')
  })

  it('tableColumns excludes action column when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    const state = wrapper.vm.$.setupState
    const names = state.tableColumns.map((c) => c.name)
    expect(names).not.toContain('action')
  })

  it('totalAmountColspan equals columns length when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.totalAmountColspan).toBe(state.tableColumns.length)
  })

  it('totalAmountColspan is columns length - 1 when not disabled', () => {
    const wrapper = mountComponent({ disabled: false })
    const state = wrapper.vm.$.setupState
    expect(state.totalAmountColspan).toBe(state.tableColumns.length - 1)
  })

  it('purchaseItems computed returns itemList from modelValue', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // purchaseItems from empty modelValue returns []
    expect(state.purchaseItems).toHaveLength(0)
  })

  it('discount computed returns modelValue.discount', () => {
    const wrapper = mountComponent({ modelValue: { ...defaultModelValue, discount: 5 } })
    const state = wrapper.vm.$.setupState
    expect(state.discount).toBe(5)
  })

  it('setting discount emits update:modelValue', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.discount = 10
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('shippingCost computed returns modelValue.shippingCost', () => {
    const wrapper = mountComponent({ modelValue: { ...defaultModelValue, shippingCost: 25 } })
    const state = wrapper.vm.$.setupState
    expect(state.shippingCost).toBe(25)
  })

  it('handleCustomFieldUpdate merges into customFieldValue', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleCustomFieldUpdate({ field1: 'val1' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleSectionChange adds items to purchaseItems', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent({
      modelValue: { ...defaultModelValue, itemList: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleSectionChange([
      { productId: 10, productDisplayName: 'Product A', price: 100, taxRate: 0, quantity: 2 },
    ])
    vi.runAllTimers()
    await nextTick()
    vi.useRealTimers()

    // The row is pushed and the list committed in two separate timer ticks.
    // onMounted's buildDefaultData emits again afterwards, rebuilt from the
    // original prop (shallowMount never re-binds modelValue), so take the
    // emission handleSectionChange produced rather than the last one.
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const itemList = emitted.map((e) => e[0].itemList).find((l) => l && l.length)
    expect(itemList).toHaveLength(1)
    expect(itemList[0]).toMatchObject({
      productId: 10,
      itemName: 'Product A',
      price: 100,
      quantity: 2,
      taxRate: 0,
    })
  })

  // Reading the computeds (above) never reaches their set() bodies, which are
  // where row identity and the running totals are actually persisted.
  describe('writing through the computed setters', () => {
    // onMounted seeds defaults on a deferred tick, so let that settle first and
    // then read only what the setter under test emitted.
    const settle = async (wrapper) => {
      await flushPromises()
      return (wrapper.emitted('update:modelValue') || []).length
    }
    const emittedAfter = (wrapper, from) => wrapper.emitted('update:modelValue')[from][0]

    it('stamps a guid onto rows that arrive without one', async () => {
      const wrapper = mountComponent()
      const from = await settle(wrapper)
      wrapper.vm.$.setupState.purchaseItems = [{ productId: 1 }]
      await nextTick()
      expect(emittedAfter(wrapper, from).itemList[0].guid).toBe('test-guid')
    })

    it('leaves an existing row guid untouched', async () => {
      const wrapper = mountComponent()
      const from = await settle(wrapper)
      wrapper.vm.$.setupState.purchaseItems = [{ productId: 1, guid: 'keep-me' }]
      await nextTick()
      expect(emittedAfter(wrapper, from).itemList[0].guid).toBe('keep-me')
    })

    it('treats a null item list as empty', async () => {
      const wrapper = mountComponent()
      const from = await settle(wrapper)
      wrapper.vm.$.setupState.purchaseItems = null
      await nextTick()
      expect(emittedAfter(wrapper, from).itemList).toEqual([])
    })

    it('purchase setter replaces the whole model value', async () => {
      const wrapper = mountComponent()
      const from = await settle(wrapper)
      wrapper.vm.$.setupState.purchase = { currencyId: 4, itemList: [] }
      await nextTick()
      expect(emittedAfter(wrapper, from)).toEqual({ currencyId: 4, itemList: [] })
    })

    it('shippingCost setter merges the cost into the model value', async () => {
      const wrapper = mountComponent()
      const from = await settle(wrapper)
      wrapper.vm.$.setupState.shippingCost = 75
      await nextTick()
      expect(emittedAfter(wrapper, from).shippingCost).toBe(75)
      expect(emittedAfter(wrapper, from).currencyId).toBe(1)
    })

    it('discount setter merges the discount into the model value', async () => {
      const wrapper = mountComponent()
      const from = await settle(wrapper)
      wrapper.vm.$.setupState.discount = 12
      await nextTick()
      expect(emittedAfter(wrapper, from).discount).toBe(12)
    })
  })

  describe('default values from the custom form', () => {
    it('seeds a system field default under its paramName', async () => {
      const wrapper = mountComponent({
        customFormFields: [{ isSystemField: true, paramName: 'vendor', defaultValue: 'acme' }],
      })
      await flushPromises()
      const events = wrapper.emitted('update:modelValue')
      expect(events[events.length - 1][0].fieldValueDetails.vendor).toBe('acme')
    })

    it('seeds a custom field default under its id', async () => {
      const wrapper = mountComponent({
        customFormFields: [{ isSystemField: false, id: 42, defaultValue: 'x' }],
      })
      await flushPromises()
      const events = wrapper.emitted('update:modelValue')
      expect(events[events.length - 1][0].fieldValueDetails[42]).toBe('x')
    })

    it('skips fields that declare no default', async () => {
      const wrapper = mountComponent({
        customFormFields: [{ isSystemField: false, id: 43 }],
      })
      await flushPromises()
      const events = wrapper.emitted('update:modelValue')
      expect(events[events.length - 1][0].fieldValueDetails).toEqual({})
    })

    it('keeps an already-saved value over the field default', async () => {
      const wrapper = mountComponent({
        customFormFields: [{ isSystemField: true, paramName: 'vendor', defaultValue: 'acme' }],
        modelValue: { ...defaultModelValue, fieldValueDetails: { vendor: 'saved' } },
      })
      await flushPromises()
      const events = wrapper.emitted('update:modelValue')
      expect(events[events.length - 1][0].fieldValueDetails.vendor).toBe('saved')
    })
  })

  describe('guid normalisation on mount', () => {
    it('stamps guids onto pre-existing rows that lack them', async () => {
      const wrapper = mountComponent({
        modelValue: { ...defaultModelValue, itemList: [{ productId: 1 }] },
      })
      await flushPromises()
      const events = wrapper.emitted('update:modelValue')
      const withList = events.map((e) => e[0]).filter((v) => v.itemList?.length)
      expect(withList[0].itemList[0].guid).toBe('test-guid')
    })

    it('emits no row rewrite when the list is empty', async () => {
      const wrapper = mountComponent({
        modelValue: { ...defaultModelValue, itemList: [] },
      })
      await flushPromises()
      const events = wrapper.emitted('update:modelValue') || []
      expect(events.every((e) => (e[0].itemList || []).length === 0)).toBe(true)
    })
  })

  // The totals block lives in MultipleFormItem's additional-rows slot, which
  // the module-level stub does not render.
  describe('totals rows', () => {
    const mountTotals = (props = {}) =>
      shallowMount(OrderItemSection, {
        props: {
          modelValue: {
            ...defaultModelValue,
            itemList: [{ productId: 1, guid: 'g1' }],
            subTotal: 500,
          },
          hiddenColumns: ['receivedQuantity'],
          ...props,
        },
        global: { stubs: { MultipleFormItem: listStub } },
      })

    it('renders the item table once there is at least one row', () => {
      expect(mountTotals().find('.order-item-table').exists()).toBe(true)
    })

    it('renders no item table when the list is empty', () => {
      const wrapper = mountTotals({ modelValue: { ...defaultModelValue, itemList: [] } })
      expect(wrapper.find('.order-item-table').exists()).toBe(false)
    })

    it('renders the sub total label', () => {
      expect(mountTotals().text()).toContain('sub_total')
    })

    it('renders the discount label', () => {
      expect(mountTotals().text()).toContain('discount')
    })

    it('renders editable total fields when the form is not disabled', () => {
      const wrapper = mountTotals({ disabled: false })
      expect(wrapper.findAllComponents({ name: 'FlotoFormItem' }).length).toBeGreaterThan(0)
    })

    it('renders read-only formatted amounts when the form is disabled', () => {
      const wrapper = mountTotals({ disabled: true })
      expect(wrapper.find('.disabled-amount').exists()).toBe(true)
      expect(wrapper.find('.disabled-amount').text()).toContain('500')
    })

    it('hides the totals block when hideTotal is set', () => {
      const wrapper = mountTotals({ hideTotal: true })
      expect(wrapper.text()).not.toContain('sub_total')
    })

    it('renders a currency picker beside the price column header', () => {
      expect(mountTotals().findAllComponents({ name: 'CurrencyPicker' }).length).toBeGreaterThan(0)
    })

    it('renders one row component per item', () => {
      expect(mountTotals().findAllComponents({ name: 'PurchaseItemRow' })).toHaveLength(1)
    })
  })

  // Every totals field writes through a v-model handler; rendering the row is
  // not enough to execute it.
  describe('editing the totals fields', () => {
    const formItemStub = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'value', 'placeholder', 'validationLabel', 'disabled', 'type'],
      emits: ['update:modelValue', 'update'],
      template: '<div class="form-item" />',
    }
    const currencyStub = {
      name: 'CurrencyPicker',
      props: ['modelValue', 'textOnly', 'disabled', 'mandatory'],
      emits: ['update:modelValue'],
      template: '<span class="currency" />',
    }

    // `value` is a computed over props.modelValue, so v-model="value.x" mutates
    // the passed object in place instead of emitting; hand the object back.
    const mountEditable = (props = {}) => {
      const model = {
        ...defaultModelValue,
        itemList: [{ productId: 1, guid: 'g1' }],
        subTotal: 500,
        ...(props.modelValue || {}),
      }
      const wrapper = shallowMount(OrderItemSection, {
        props: {
          ...props,
          modelValue: model,
          hiddenColumns: ['receivedQuantity'],
        },
        global: {
          stubs: {
            MultipleFormItem: listStub,
            FlotoFormItem: formItemStub,
            CurrencyPicker: currencyStub,
          },
        },
      })
      wrapper.model = model
      return wrapper
    }

    const lastModel = (wrapper) => {
      const events = wrapper.emitted('update:modelValue')
      return events[events.length - 1][0]
    }

    const byPlaceholder = (wrapper, placeholder) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('placeholder') === placeholder)

    it.each([
      ['sub_total', 'subTotal', 640],
      ['total_net', 'totalNet', 700],
    ])('writes the %s field back into the model', async (placeholder, key, next) => {
      const wrapper = mountEditable()
      await flushPromises()
      await byPlaceholder(wrapper, placeholder).vm.$emit('update:modelValue', next)
      expect(wrapper.model[key]).toBe(next)
    })

    // discount and shippingCost go through their own computed setters, which do
    // emit a whole new model value.
    it('writes the discount percentage back into the model', async () => {
      const wrapper = mountEditable()
      await flushPromises()
      await byPlaceholder(wrapper, 'discount').vm.$emit('update:value', 15)
      expect(lastModel(wrapper).discount).toBe(15)
    })

    it('writes the shipping cost back into the model', async () => {
      const wrapper = mountEditable()
      await flushPromises()
      await byPlaceholder(wrapper, 'shipping_charges').vm.$emit('update:modelValue', 45)
      expect(lastModel(wrapper).shippingCost).toBe(45)
    })

    it('writes the currency back into the model from the header picker', async () => {
      const wrapper = mountEditable()
      await flushPromises()
      await wrapper
        .findAllComponents({ name: 'CurrencyPicker' })[0]
        .vm.$emit('update:modelValue', 3)
      expect(wrapper.model.currencyId).toBe(3)
    })

    it('renders a currency picker for each totals row', () => {
      const wrapper = mountEditable()
      expect(wrapper.findAllComponents({ name: 'CurrencyPicker' }).length).toBeGreaterThan(1)
    })

    it('accepts a currency change from every totals-row picker', async () => {
      const wrapper = mountEditable()
      await flushPromises()
      const pickers = wrapper.findAllComponents({ name: 'CurrencyPicker' })
      for (let i = 0; i < pickers.length; i++) {
        await pickers[i].vm.$emit('update:modelValue', 10 + i)
      }
      expect(wrapper.model.currencyId).toBe(10 + pickers.length - 1)
    })

    it.each([
      ['discount', 'discountAmount', 60],
      ['total_cost', 'totalCost', 1800],
    ])('writes the read-only %s amount back into the model', async (placeholder, key, next) => {
      const wrapper = mountEditable()
      await flushPromises()
      const fields = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .filter((c) => c.props('placeholder') === placeholder)
      await fields[fields.length - 1].vm.$emit('update:modelValue', next)
      expect(wrapper.model[key]).toBe(next)
    })

    it('replaces the row list when the list component writes back', async () => {
      const wrapper = mountEditable()
      await flushPromises()
      const before = (wrapper.emitted('update:modelValue') || []).length
      await wrapper
        .findComponent({ name: 'MultipleFormItem' })
        .vm.$emit('update:modelValue', [{ productId: 2 }])
      const events = wrapper.emitted('update:modelValue')
      expect(events.length).toBeGreaterThan(before)
      expect(events[events.length - 1][0].itemList[0].guid).toBe('test-guid')
    })

    describe('custom charge rows', () => {
      const percentageField = {
        id: 90,
        title: 'Handling',
        percentageField: true,
        isSystemField: false,
        hidden: false,
        attributes: { operation: 'add' },
      }
      const flatField = {
        id: 91,
        title: 'Freight',
        percentageField: false,
        isSystemField: true,
        paramName: 'freight',
        hidden: false,
        attributes: { operation: 'subtract' },
      }

      it('renders a row per custom charge field', () => {
        const wrapper = mountEditable({ customFormFields: [percentageField, flatField] })
        expect(wrapper.text()).toContain('Handling')
        expect(wrapper.text()).toContain('Freight')
      })

      it('marks a subtract charge with a minus sign', () => {
        const wrapper = mountEditable({ customFormFields: [flatField] })
        expect(wrapper.text()).toContain('-')
      })

      it('stores a percentage charge under the field id', async () => {
        const wrapper = mountEditable({ customFormFields: [percentageField] })
        await flushPromises()
        await byPlaceholder(wrapper, 'Handling').vm.$emit('update', 5)
        expect(lastModel(wrapper).fieldValueDetails[90]).toBe(5)
      })

      it('stores a flat charge under the system paramName', async () => {
        const wrapper = mountEditable({ customFormFields: [flatField] })
        await flushPromises()
        const fields = wrapper
          .findAllComponents({ name: 'FlotoFormItem' })
          .filter((c) => c.props('placeholder') === 'Freight')
        await fields[fields.length - 1].vm.$emit('update', 30)
        expect(lastModel(wrapper).fieldValueDetails.freight).toBe(30)
      })

      it('ignores the amount field update for a percentage charge', async () => {
        const wrapper = mountEditable({ customFormFields: [percentageField] })
        await flushPromises()
        const before = (wrapper.emitted('update:modelValue') || []).length
        const fields = wrapper
          .findAllComponents({ name: 'FlotoFormItem' })
          .filter((c) => c.props('placeholder') === 'Handling')
        await fields[fields.length - 1].vm.$emit('update', 99)
        expect((wrapper.emitted('update:modelValue') || []).length).toBe(before)
      })
    })
  })

  describe('add-item drawer', () => {
    it('is offered while the list is under the item cap', () => {
      const wrapper = mountComponent({ allowedMaxItem: 2 })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(true)
    })

    it('is withdrawn once the list reaches the item cap', () => {
      const wrapper = mountComponent({
        allowedMaxItem: 1,
        modelValue: { ...defaultModelValue, itemList: [{ productId: 1, guid: 'g' }] },
      })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(false)
    })

    it('is hidden entirely when the section is disabled', () => {
      const wrapper = mountComponent({ disabled: true })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(false)
    })
  })
})

describe('OrderItemSection — column matrix and item selection', () => {
  const listStub = {
    name: 'MultipleFormItem',
    props: ['modelValue', 'canAdd'],
    template: `<div>
      <slot :item="{ guid: 'g1' }" :index="0" :remove="() => {}" :update="() => {}" />
      <slot name="additional-rows" />
    </div>`,
  }

  const baseModel = {
    currencyId: 1,
    itemList: [{ guid: 'g1', productId: 1, price: 10, quantity: 1, totalAmount: 10 }],
    discount: 0,
    shippingCost: 0,
    fieldValueDetails: {},
  }

  const mountSection = (props = {}) =>
    shallowMount(OrderItemSection, {
      props: { modelValue: { ...baseModel }, hiddenColumns: [], ...props },
      global: { stubs: { MultipleFormItem: listStub } },
    })

  const columnNames = (wrapper) => wrapper.vm.$.setupState.tableColumns.map((c) => c.name)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('table columns', () => {
    it('shows every optional column when nothing is hidden', () => {
      const names = columnNames(mountSection())
      expect(names).toContain('part_number')
      expect(names).toContain('price')
      expect(names).toContain('tax_rate (%)')
      expect(names).toContain('remaining_quantity')
      expect(names).toContain('received_quantity')
      expect(names).toContain('asset_type')
      expect(names).toContain('amount')
    })

    it.each([
      ['partNumber', 'part_number'],
      ['price', 'price'],
      ['taxRate', 'tax_rate (%)'],
      ['remainingQuantity', 'remaining_quantity'],
      ['receivedQuantity', 'received_quantity'],
      ['assetTypeId', 'asset_type'],
      ['amount', 'amount'],
    ])('drops the %s column when hidden', (key, label) => {
      expect(columnNames(mountSection({ hiddenColumns: [key] }))).not.toContain(label)
    })

    it('offers an action column while editable', () => {
      expect(columnNames(mountSection())).toContain('action')
    })

    it('drops the action column and relabels quantity when disabled', () => {
      const names = columnNames(mountSection({ disabled: true }))
      expect(names).not.toContain('action')
      expect(names).toContain('ordered_quantity')
      expect(names).not.toContain('quantity')
    })

    it('labels the quantity column plainly while editable', () => {
      expect(columnNames(mountSection())).toContain('quantity')
    })

    it('spans the totals row across every column but the action one while editable', () => {
      const wrapper = mountSection()
      const state = wrapper.vm.$.setupState
      expect(state.totalAmountColspan).toBe(state.tableColumns.length - 1)
    })

    it('spans the totals row across every column when disabled', () => {
      const wrapper = mountSection({ disabled: true })
      const state = wrapper.vm.$.setupState
      expect(state.totalAmountColspan).toBe(state.tableColumns.length)
    })

    it('gives the amount column a right-aligned style and the action column a width', () => {
      const cols = mountSection().vm.$.setupState.tableColumns
      expect(cols.find((c) => c.name === 'amount').style).toBe('text-align: right')
      expect(cols.find((c) => c.name === 'action').width).toBe('60px')
      expect(cols.find((c) => c.name === 'part_number').width).toBeUndefined()
    })
  })

  describe('item picker', () => {
    it('offers the item drawer while under the item cap', () => {
      const wrapper = mountSection({ allowedMaxItem: 5 })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(true)
    })

    it('hides the item drawer once the cap is reached', () => {
      const wrapper = mountSection({ allowedMaxItem: 1 })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(false)
    })

    it('hides the whole header when disabled', () => {
      const wrapper = mountSection({ disabled: true, allowedMaxItem: 5 })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(false)
    })

    it('treats a missing item list as empty when checking the cap', () => {
      const wrapper = mountSection({
        modelValue: { ...baseModel, itemList: undefined },
        allowedMaxItem: 1,
      })
      expect(wrapper.findComponent({ name: 'PurchaseItemDrawer' }).exists()).toBe(true)
    })
  })

  describe('handleSectionChange', () => {
    it('appends the selected products with their price, tax and quantity', async () => {
      vi.useFakeTimers()
      const wrapper = mountSection({ modelValue: { ...baseModel, itemList: [] } })
      wrapper.vm.$.setupState.handleSectionChange([
        {
          productId: 5,
          productDisplayName: 'Widget',
          partNumber: 'PN-5',
          price: 100,
          taxRate: 10,
          quantity: 2,
        },
      ])
      vi.runAllTimers()
      await nextTick()
      // buildDefaultData emits again on its own nextTick, so pick the emission
      // that actually carries the appended row
      const emitted = wrapper
        .emitted('update:modelValue')
        .map((c) => c[0])
        .find((v) => (v.itemList || []).length === 1)
      expect(emitted).toBeDefined()
      expect(emitted.itemList[0]).toMatchObject({
        productId: 5,
        itemName: 'Widget',
        partNumber: 'PN-5',
        price: 100,
        taxRate: 10,
        quantity: 2,
      })
      vi.useRealTimers()
    })

    it('defaults a product with no price, tax or quantity', async () => {
      vi.useFakeTimers()
      const wrapper = mountSection({ modelValue: { ...baseModel, itemList: [] } })
      wrapper.vm.$.setupState.handleSectionChange([
        { productId: 6, productDisplayName: 'Bare', partNumber: 'PN-6' },
      ])
      vi.runAllTimers()
      await nextTick()
      const emitted = wrapper
        .emitted('update:modelValue')
        .map((c) => c[0])
        .find((v) => (v.itemList || []).length === 1)
      expect(emitted).toBeDefined()
      expect(emitted.itemList[0]).toMatchObject({ price: 0, taxRate: 0, quantity: 1 })
      vi.useRealTimers()
    })
  })

  describe('purchaseItems setter', () => {
    it('stamps a guid on any row that lacks one', () => {
      const wrapper = mountSection()
      wrapper.vm.$.setupState.purchaseItems = [{ productId: 1 }, { guid: 'keep', productId: 2 }]
      const emitted = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(emitted.itemList[0].guid).toBeDefined()
      expect(emitted.itemList[1].guid).toBe('keep')
    })

    it('treats a cleared list as empty', () => {
      const wrapper = mountSection()
      wrapper.vm.$.setupState.purchaseItems = null
      expect(wrapper.emitted('update:modelValue').at(-1)[0].itemList).toEqual([])
    })

    it('reads an empty list when the model carries none', () => {
      const wrapper = mountSection({ modelValue: { ...baseModel, itemList: undefined } })
      expect(wrapper.vm.$.setupState.purchaseItems).toEqual([])
    })
  })
})

describe('OrderItemSection — read-only custom charge rows', () => {
  const listStub = {
    name: 'MultipleFormItem',
    props: ['modelValue', 'canAdd'],
    template: `<div>
      <slot :item="{ guid: 'g1' }" :index="0" :remove="() => {}" :update="() => {}" />
      <slot name="additional-rows" />
    </div>`,
  }

  const percentageField = {
    id: 90,
    title: 'Handling',
    percentageField: true,
    isSystemField: false,
    hidden: false,
    attributes: { operation: 'add' },
  }

  const systemPercentageField = {
    id: 92,
    title: 'Duty',
    percentageField: true,
    isSystemField: true,
    paramName: 'duty',
    hidden: false,
    attributes: { operation: 'add' },
  }

  const flatField = {
    id: 91,
    title: 'Freight',
    percentageField: false,
    isSystemField: true,
    paramName: 'freight',
    hidden: false,
    attributes: { operation: 'subtract' },
  }

  const mountReadOnly = (customFormFields, model = {}) =>
    shallowMount(OrderItemSection, {
      props: {
        modelValue: {
          currencyId: 1,
          itemList: [{ guid: 'g1', productId: 1, price: 10, quantity: 1, totalAmount: 10 }],
          discount: 0,
          shippingCost: 0,
          fieldValueDetails: {},
          ...model,
        },
        hiddenColumns: [],
        disabled: true,
        customFormFields,
      },
      global: {
        stubs: {
          MultipleFormItem: listStub,
          CurrencyPicker: {
            name: 'CurrencyPicker',
            props: ['modelValue', 'textOnly', 'disabled', 'mandatory'],
            template: '<span class="currency" />',
          },
        },
      },
    })

  // discount and shipping rows also use .disabled-amount, so scope to the row
  // carrying the charge title
  const chargeCell = (wrapper, title) => {
    const row = wrapper.findAll('tr').find((r) => r.text().includes(title))
    expect(row, `no charge row titled ${title}`).toBeDefined()
    return row.find('.disabled-amount')
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders read-only amounts instead of inputs when disabled', () => {
    const wrapper = mountReadOnly([flatField])
    expect(chargeCell(wrapper, 'Freight').exists()).toBe(true)
    expect(
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .filter((c) => c.props('placeholder') === 'Freight')
    ).toHaveLength(0)
  })

  it('shows a flat charge as a plain formatted amount', () => {
    const wrapper = mountReadOnly([flatField], { '91Amount': 30 })
    const cell = chargeCell(wrapper, 'Freight')
    expect(cell.text()).toBe('30')
    expect(cell.attributes('title')).toBe('30')
  })

  it('falls back to zero when a flat charge has no amount', () => {
    const wrapper = mountReadOnly([flatField])
    expect(chargeCell(wrapper, 'Freight').text()).toBe('0')
  })

  it('shows a percentage charge with its rate and amount', () => {
    const wrapper = mountReadOnly([percentageField], {
      fieldValueDetails: { 90: 12.5 },
      '90Amount': 45,
    })
    const cell = chargeCell(wrapper, 'Handling')
    expect(cell.text()).toContain('(12.50%)')
    expect(cell.text()).toContain('45')
    expect(cell.attributes('title')).toBe('(12.50%) 45')
  })

  it('reads a system percentage charge by its paramName', () => {
    const wrapper = mountReadOnly([systemPercentageField], {
      fieldValueDetails: { duty: 7 },
      '92Amount': 14,
    })
    expect(chargeCell(wrapper, 'Duty').text()).toContain('(7.00%)')
  })

  it('falls back to a zero rate when the percentage charge has no value', () => {
    const wrapper = mountReadOnly([percentageField])
    const cell = chargeCell(wrapper, 'Handling')
    expect(cell.text()).toContain('(0.00%)')
    expect(cell.attributes('title')).toBe('(0.00%) 0')
  })

  it('marks a subtract charge with a minus and an add charge with a plus', () => {
    const wrapper = mountReadOnly([percentageField, flatField])
    const text = wrapper.text()
    expect(text).toContain('+')
    expect(text).toContain('-')
    expect(text).toContain('Handling')
    expect(text).toContain('Freight')
  })

  it('appends a percent marker to a percentage charge title', () => {
    const wrapper = mountReadOnly([percentageField])
    expect(wrapper.text()).toContain('(%)')
  })

  it('omits the action column spacer cell when disabled', () => {
    const wrapper = mountReadOnly([flatField])
    const state = wrapper.vm.$.setupState
    expect(state.totalAmountColspan).toBe(state.tableColumns.length)
  })
})

describe('OrderItemSection — editable custom charge sizing', () => {
  const listStub = {
    name: 'MultipleFormItem',
    props: ['modelValue', 'canAdd'],
    template: `<div>
      <slot :item="{ guid: 'g1' }" :index="0" :remove="() => {}" :update="() => {}" />
      <slot name="additional-rows" />
    </div>`,
  }

  const mountEditableSection = (customFormFields) =>
    shallowMount(OrderItemSection, {
      props: {
        modelValue: {
          currencyId: 1,
          itemList: [{ guid: 'g1', productId: 1, price: 10, quantity: 1, totalAmount: 10 }],
          discount: 0,
          shippingCost: 0,
          fieldValueDetails: {},
        },
        hiddenColumns: [],
        disabled: false,
        customFormFields,
      },
      global: {
        stubs: {
          MultipleFormItem: listStub,
          FlotoFormItem: {
            name: 'FlotoFormItem',
            props: ['modelValue', 'value', 'placeholder', 'validationLabel', 'disabled', 'type'],
            emits: ['update:modelValue', 'update'],
            template: '<div class="form-item" />',
          },
          CurrencyPicker: {
            name: 'CurrencyPicker',
            props: ['modelValue', 'textOnly', 'disabled', 'mandatory'],
            template: '<span class="currency" />',
          },
        },
      },
    })

  const fieldsTitled = (wrapper, title) =>
    wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .filter((c) => c.props('placeholder') === title)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders both a rate and an amount input for a percentage charge', () => {
    const wrapper = mountEditableSection([
      {
        id: 90,
        title: 'Handling',
        percentageField: true,
        isSystemField: false,
        hidden: false,
        attributes: { operation: 'add' },
      },
    ])
    expect(fieldsTitled(wrapper, 'Handling')).toHaveLength(2)
  })

  it('renders only an amount input for a flat charge', () => {
    const wrapper = mountEditableSection([
      {
        id: 91,
        title: 'Freight',
        percentageField: false,
        isSystemField: true,
        paramName: 'freight',
        hidden: false,
        attributes: { operation: 'subtract' },
      },
    ])
    expect(fieldsTitled(wrapper, 'Freight')).toHaveLength(1)
  })

  it('disables the rate input for a hidden percentage charge', () => {
    const wrapper = mountEditableSection([
      {
        id: 90,
        title: 'Handling',
        percentageField: true,
        isSystemField: false,
        hidden: true,
        attributes: { operation: 'add' },
      },
    ])
    const fields = fieldsTitled(wrapper, 'Handling')
    expect(fields[0].props('disabled')).toBe(true)
    expect(fields[1].props('disabled')).toBe(true)
  })

  it('leaves the amount input enabled for a visible flat charge', () => {
    const wrapper = mountEditableSection([
      {
        id: 91,
        title: 'Freight',
        percentageField: false,
        isSystemField: false,
        hidden: false,
        attributes: { operation: 'add' },
      },
    ])
    expect(fieldsTitled(wrapper, 'Freight')[0].props('disabled')).toBe(false)
  })
})
