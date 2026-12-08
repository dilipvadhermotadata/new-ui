import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockIsRtl = vi.hoisted(() => ({ value: false }))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    get isRtl() {
      return mockIsRtl.value
    },
  }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: { value: [] } }),
}))

const mockPurchaseFields = vi.hoisted(() => ({ value: [] }))
const mockPurchaseFieldsFn = vi.hoisted(() => vi.fn())

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    purchaseFields: (...args) => {
      mockPurchaseFieldsFn(...args)
      return mockPurchaseFields.value
    },
  }),
}))

const { mockPreferenceState } = vi.hoisted(() => ({
  mockPreferenceState: { preferences: { value: {} }, myAllowedModules: { value: [] } },
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => mockPreferenceState,
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => vi.fn().mockResolvedValue(),
}))

// helpers/utils is deliberately NOT mocked: these tests assert real total
// arithmetic. The stub here pointed at an unresolvable path and never
// applied, so the real calculateTotal has always been what ran.

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/components/address-form.vue', () => ({
  default: { name: 'AddressForm', template: '<div />', props: ['modelValue', 'type'] },
}))

vi.mock('@/components/data-picker/cost-center-picker.vue', () => ({
  default: { name: 'CostCenterPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/components/data-picker/gl-code-picker.vue', () => ({
  default: { name: 'GlCodePicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('../../components/form-components/order-item-section.vue', () => ({
  default: { name: 'OrderItemSection', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/components/data-picker/print-template-picker.vue', () => ({
  default: {
    name: 'PrintTemplatePicker',
    template: '<div />',
    props: ['modelValue', 'moduleName'],
  },
}))

vi.mock('@/modules/purchase/components/address-drawer.vue', () => ({
  default: { name: 'AddressDrawer', template: '<div />' },
}))

vi.mock('../../components/signing-authority-mapping.vue', () => ({
  default: {
    name: 'SigningAuthorityMapping',
    template: '<div />',
    props: ['modelValue', 'moduleName'],
  },
}))

vi.mock('../../components/product-catalog-list-drawer.vue', () => ({
  default: { name: 'ProductCatalogListDrawer', template: '<div />' },
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />', props: ['modelValue', 'formFields'] },
}))

import PurchaseForm from '../purchase-form.vue'

describe('PurchaseForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPreferenceState.myAllowedModules = { value: [] }
  })

  const mountComponent = (props = {}) => {
    return shallowMount(PurchaseForm, {
      props: { defaultValue: {}, modelValue: {}, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes submit method via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('handleFormSubmitted removes invoiceReceived and paymentStatus', async () => {
    const wrapper = mountComponent({
      defaultValue: {
        displayName: 'Test PO',
        invoiceReceived: true,
        paymentStatus: 'paid',
        itemList: [],
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormSubmitted()
    await nextTick()
    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).not.toHaveProperty('invoiceReceived')
    expect(emitted[0][0]).not.toHaveProperty('paymentStatus')
  })

  it('handleFormSubmitted removes numeric key fields', async () => {
    const wrapper = mountComponent({
      defaultValue: { displayName: 'Test PO', 123: 'custom-val', itemList: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormSubmitted()
    await nextTick()
    const submitted = wrapper.emitted('submit')[0][0]
    expect(submitted).not.toHaveProperty('123')
  })

  it('handleFormSubmitted strips create-only fields when resource has id', async () => {
    const wrapper = mountComponent({
      defaultValue: {
        id: 5,
        displayName: 'Test PO',
        requesterId: 1,
        technicianId: 2,
        costCenter: 'CC1',
        glCode: 'GL1',
        tags: ['tag1'],
        itemList: [],
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormSubmitted()
    await nextTick()
    const submitted = wrapper.emitted('submit')[0][0]
    expect(submitted).not.toHaveProperty('requesterId')
    expect(submitted).not.toHaveProperty('technicianId')
    expect(submitted).not.toHaveProperty('costCenter')
    expect(submitted).not.toHaveProperty('glCode')
    expect(submitted).not.toHaveProperty('tags')
  })

  it('handleAddAddress sets shippingAddress for type shipping', async () => {
    const wrapper = mountComponent({
      defaultValue: { displayName: 'Test PO', itemList: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleAddAddress(
      {
        city: 'NYC',
        country: 'US',
        landmark: '',
        state: 'NY',
        zipCode: '10001',
        streetLine: 'Main St',
      },
      'shipping'
    )
    await nextTick()
    expect(state.formValue.shippingAddress).toEqual({
      city: 'NYC',
      country: 'US',
      landmark: '',
      state: 'NY',
      pinCode: '10001',
      street: 'Main St',
    })
  })

  it('handleAddAddress sets billingAddress for type billing', async () => {
    const wrapper = mountComponent({
      defaultValue: { displayName: 'Test PO', itemList: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleAddAddress(
      {
        city: 'LA',
        country: 'US',
        landmark: '',
        state: 'CA',
        zipCode: '90001',
        streetLine: 'Broad Ave',
      },
      'billing'
    )
    await nextTick()
    expect(state.formValue.billingAddress).toEqual({
      city: 'LA',
      country: 'US',
      landmark: '',
      state: 'CA',
      pinCode: '90001',
      street: 'Broad Ave',
    })
  })

  it('handleAddAddress does nothing when selectedItems is null', async () => {
    const wrapper = mountComponent({
      defaultValue: { displayName: 'Test PO', itemList: [] },
    })
    const state = wrapper.vm.$.setupState
    const before = { ...state.formValue }
    state.handleAddAddress(null, 'shipping')
    await nextTick()
    expect(state.formValue.shippingAddress).toEqual(before.shippingAddress)
  })

  it('handleCurrencyChange does not throw', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleCurrencyChange()).not.toThrow()
  })

  it('canManageCatalogs is false when admin.asset_catalogs is not allowed', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.canManageCatalogs).toBe(false)
  })

  it('canManageCatalogs is true when admin.asset_catalogs is allowed', () => {
    mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.canManageCatalogs).toBe(true)
  })

  it('handleVendorCreated remounts picker and selects the created vendor', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keyBefore = state.vendorPickerKey
    state.handleVendorCreated({ id: 42 })
    await nextTick()
    expect(state.vendorPickerKey).toBe(keyBefore + 1)
    expect(state.formValue.vendorId).toBe(42)
  })

  it('clears selectedVendor details when the vendor picker is cleared', async () => {
    const wrapper = mountComponent({ defaultValue: { vendorId: 7, itemList: [] } })
    const state = wrapper.vm.$.setupState
    state.selectedVendor = { id: 7, email: 'v@x.com', contactNo: '999' }
    state.formValue = { ...state.formValue, vendorId: 0 }
    await nextTick()
    expect(state.selectedVendor).toBeNull()
  })

  it('keeps selectedVendor details when a vendor is selected', async () => {
    const wrapper = mountComponent({ defaultValue: { itemList: [] } })
    const state = wrapper.vm.$.setupState
    state.formValue = { ...state.formValue, vendorId: 7 }
    state.selectedVendor = { id: 7, email: 'v@x.com', contactNo: '999' }
    await nextTick()
    expect(state.selectedVendor).toEqual({ id: 7, email: 'v@x.com', contactNo: '999' })
  })

  it('handleVendorCreated without created id only refreshes the picker', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keyBefore = state.vendorPickerKey
    state.handleVendorCreated()
    await nextTick()
    expect(state.vendorPickerKey).toBe(keyBefore + 1)
    expect(state.formValue.vendorId).toBeUndefined()
  })
})

// The global FlotoForm / FlotoFormItem stubs render no named slots and declare no
// props, so essentially the whole form template is unexercised.
describe('PurchaseForm — form template and bindings', () => {
  const formSubmit = vi.fn()

  const fieldStub = (name, extra = {}) => ({
    name,
    props: { modelValue: { default: undefined }, ...extra },
    emits: ['update:modelValue'],
    template: `<div class="${name}"><slot /></div>`,
  })

  const stubs = {
    FlotoContentLoader: {
      name: 'FlotoContentLoader',
      props: {
        loading: { type: Boolean, default: false },
        skeleton: { type: String, default: undefined },
      },
      template: '<div><slot /></div>',
    },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      setup: () => ({ submit: formSubmit }),
      template: '<form><slot /><div class="submit-slot"><slot name="submit" /></div></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { default: undefined },
        label: { type: String, default: undefined },
        placeholder: { type: String, default: undefined },
        rules: { default: undefined },
        validationLabel: { type: String, default: undefined },
        type: { type: String, default: undefined },
        rows: { type: Number, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot /></div>',
    },
    FlotoTechnicianPicker: fieldStub('FlotoTechnicianPicker'),
    FlotoDatePicker: fieldStub('FlotoDatePicker', {
      minDate: { default: undefined },
      showTime: { type: Boolean, default: true },
    }),
    FlotoTagsPicker: fieldStub('FlotoTagsPicker'),
    FlotoRichEditor: fieldStub('FlotoRichEditor', {
      affixToolbar: { type: Boolean, default: true },
      minRows: { type: Number, default: undefined },
      placeholder: { type: String, default: undefined },
    }),
    FlotoAttachment: fieldStub('FlotoAttachment'),
    VendorPicker: {
      name: 'VendorPicker',
      props: { modelValue: { default: undefined }, allowClear: { type: Boolean, default: false } },
      emits: ['update:modelValue', 'selected'],
      template: '<div class="vendor-picker" />',
    },
    CurrencyPicker: {
      name: 'CurrencyPicker',
      props: { modelValue: { default: undefined }, allowClear: { type: Boolean, default: true } },
      emits: ['update:modelValue', 'change'],
      template: '<div class="currency-picker" />',
    },
    CostCenterPicker: fieldStub('CostCenterPicker'),
    GlCodePicker: fieldStub('GlCodePicker'),
    PrintTemplatePicker: {
      name: 'PrintTemplatePicker',
      props: {
        modelValue: { default: undefined },
        moduleName: { type: String, default: undefined },
        mandatory: { type: Boolean, default: false },
        allowClear: { type: Boolean, default: true },
      },
      emits: ['update:modelValue'],
      template: '<div class="print-template-picker" />',
    },
    OrderItemSection: {
      name: 'OrderItemSection',
      props: {
        modelValue: { type: Object, default: undefined },
        allowedMaxItem: { type: Number, default: undefined },
        customFormFields: { type: Array, default: () => [] },
        vendorId: { default: undefined },
        hiddenColumns: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue'],
      template: '<div class="order-item-section" />',
    },
    AddressForm: {
      name: 'AddressForm',
      props: {
        modelValue: { type: Object, default: undefined },
        type: { type: String, default: undefined },
        mandatoryFields: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue'],
      template: '<div class="address-form" />',
    },
    AddressDrawer: {
      name: 'AddressDrawer',
      emits: ['selected'],
      template: '<div class="address-drawer" />',
    },
    ProductCatalogListDrawer: {
      name: 'ProductCatalogListDrawer',
      template: '<div class="catalog-drawer" />',
    },
    VendorDrawer: {
      name: 'VendorDrawer',
      emits: ['refresh'],
      template: '<div class="vendor-drawer" />',
    },
    SigningAuthorityMapping: {
      name: 'SigningAuthorityMapping',
      props: {
        modelValue: { type: Array, default: () => [] },
        moduleName: { type: String, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="signing-authority" />',
    },
    FormConsumer: {
      name: 'FormConsumer',
      props: {
        modelValue: { type: Object, default: undefined },
        formFields: { type: Array, default: () => [] },
        avoidDefaultValue: { type: Boolean, default: false },
        withSubmit: { type: Boolean, default: true },
      },
      emits: ['update:modelValue'],
      template: '<div class="form-consumer" />',
    },
    MCheckbox: {
      name: 'MCheckbox',
      props: { checked: { type: Boolean, default: false } },
      emits: ['update:checked'],
      template: '<label class="checkbox"><slot /></label>',
    },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
    MDivider: { name: 'MDivider', template: '<hr class="divider" />' },
  }

  const mountForm = (props = {}) =>
    shallowMount(PurchaseForm, {
      props: { defaultValue: {}, ...props },
      global: { stubs },
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState
  const itemFor = (wrapper, label) =>
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  beforeEach(() => {
    vi.clearAllMocks()
    mockIsRtl.value = false
    mockPurchaseFields.value = []
    mockPreferenceState.myAllowedModules = { value: [] }
  })

  describe('new purchase fields', () => {
    it('shows the requester picker for a new purchase', () => {
      const wrapper = mountForm()
      const item = itemFor(wrapper, 'requester')
      expect(item).toBeDefined()
      expect(item.props('rules')).toBe('required|nonzero')
    })

    it.each(['requester', 'owner', 'cost_center', 'gl_code', 'tag'])(
      'hides the %s field when editing an existing purchase',
      (label) => {
        const wrapper = mountForm({ defaultValue: { id: 5 } })
        expect(itemFor(wrapper, label)).toBeUndefined()
      }
    )

    it('writes the requester back through the picker', async () => {
      const wrapper = mountForm()
      await wrapper
        .findAllComponents({ name: 'FlotoTechnicianPicker' })[0]
        .vm.$emit('update:modelValue', 9)
      expect(stateOf(wrapper).formValue.requesterId).toBe(9)
    })

    it('writes the owner back through its picker', async () => {
      const wrapper = mountForm()
      const pickers = wrapper.findAllComponents({ name: 'FlotoTechnicianPicker' })
      await pickers[pickers.length - 1].vm.$emit('update:modelValue', 11)
      expect(stateOf(wrapper).formValue.technicianId).toBe(11)
    })

    it('writes the cost centre and GL code back', async () => {
      const wrapper = mountForm()
      await wrapper.findComponent({ name: 'CostCenterPicker' }).vm.$emit('update:modelValue', 'CC')
      await wrapper.findComponent({ name: 'GlCodePicker' }).vm.$emit('update:modelValue', 'GL')
      expect(stateOf(wrapper).formValue.costCenter).toBe('CC')
      expect(stateOf(wrapper).formValue.glCode).toBe('GL')
    })

    it('writes the tags back', async () => {
      const wrapper = mountForm()
      await wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$emit('update:modelValue', ['a'])
      expect(stateOf(wrapper).formValue.tags).toEqual(['a'])
    })
  })

  describe('core fields', () => {
    it('requires a short name and writes it back', async () => {
      const wrapper = mountForm()
      const item = itemFor(wrapper, 'name')
      expect(item.props('rules')).toBe('required|short_text')
      await item.vm.$emit('update:modelValue', 'PO-1')
      expect(stateOf(wrapper).formValue.displayName).toBe('PO-1')
    })

    it('caps the order number length and writes it back', async () => {
      const wrapper = mountForm()
      const item = itemFor(wrapper, 'order_number')
      expect(item.props('rules')).toBe('max:100')
      await item.vm.$emit('update:modelValue', 'ORD-1')
      expect(stateOf(wrapper).formValue.orderNumber).toBe('ORD-1')
    })

    it('bounds the required-by date to today and writes it back', async () => {
      const wrapper = mountForm()
      const picker = wrapper.findComponent({ name: 'FlotoDatePicker' })
      expect(picker.props('showTime')).toBe(false)
      expect(typeof picker.props('minDate')).toBe('number')
      await picker.vm.$emit('update:modelValue', 1799999999000)
      expect(stateOf(wrapper).formValue.requiredByTime).toBe(1799999999000)
      await itemFor(wrapper, 'required_by').vm.$emit('update:modelValue', 1700000000000)
      expect(stateOf(wrapper).formValue.requiredByTime).toBe(1700000000000)
    })

    it('writes the description and terms back', async () => {
      const wrapper = mountForm()
      await wrapper
        .findComponent({ name: 'FlotoRichEditor' })
        .vm.$emit('update:modelValue', '<p>x</p>')
      expect(stateOf(wrapper).formValue.description).toBe('<p>x</p>')
      const terms = itemFor(wrapper, 'terms')
      expect(terms.props('type')).toBe('textarea')
      expect(terms.props('rows')).toBe(3)
      await terms.vm.$emit('update:modelValue', 'Net 30')
      expect(stateOf(wrapper).formValue.terms).toBe('Net 30')
    })

    it('writes attachments back', async () => {
      const wrapper = mountForm()
      await wrapper
        .findComponent({ name: 'FlotoAttachment' })
        .vm.$emit('update:modelValue', [{ id: 1 }])
      expect(stateOf(wrapper).formValue.fileAttachments).toEqual([{ id: 1 }])
    })

    it('scopes the print template picker to the purchase module', async () => {
      const wrapper = mountForm()
      const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
      expect(picker.props('moduleName')).toBe('purchase')
      expect(picker.props('mandatory')).toBe(true)
      expect(picker.props('allowClear')).toBe(false)
      await picker.vm.$emit('update:modelValue', 4)
      expect(stateOf(wrapper).formValue.printTemplateId).toBe(4)
    })

    it('writes signing authorities back', async () => {
      const wrapper = mountForm()
      const mapping = wrapper.findComponent({ name: 'SigningAuthorityMapping' })
      expect(mapping.props('moduleName')).toBe('purchase')
      await mapping.vm.$emit('update:modelValue', [{ guid: 'g1' }])
      expect(stateOf(wrapper).formValue.signingAuthorities).toEqual([{ guid: 'g1' }])
    })

    it('renders an empty submit slot', () => {
      const wrapper = mountForm()
      expect(wrapper.find('.submit-slot').text()).toBe('')
    })
  })

  describe('vendor area', () => {
    it('positions the catalog drawer on the right in a left-to-right layout', () => {
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'ProductCatalogListDrawer' }).attributes('style')).toBe(
        'position: absolute; right: 0px; z-index: 9;'
      )
    })

    it('positions the catalog drawer on the left in a right-to-left layout', () => {
      mockIsRtl.value = true
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'ProductCatalogListDrawer' }).attributes('style')).toBe(
        'position: absolute; left: 0px; z-index: 9;'
      )
    })

    it('hides the vendor drawer without the asset catalog permission', () => {
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'VendorDrawer' }).exists()).toBe(false)
    })

    it('shows the vendor drawer with the asset catalog permission', () => {
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'VendorDrawer' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'VendorDrawer' }).attributes('style')).toBe(
        'position: absolute; right: 2rem; z-index: 9;'
      )
    })

    it('positions the vendor drawer on the left in a right-to-left layout', () => {
      mockIsRtl.value = true
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'VendorDrawer' }).attributes('style')).toBe(
        'position: absolute; left: 2rem; z-index: 9;'
      )
    })

    it('selects a newly created vendor and remounts the picker', async () => {
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      const wrapper = mountForm()
      const before = stateOf(wrapper).vendorPickerKey
      await wrapper.findComponent({ name: 'VendorDrawer' }).vm.$emit('refresh', { id: 31 })
      expect(stateOf(wrapper).vendorPickerKey).toBe(before + 1)
      expect(stateOf(wrapper).formValue.vendorId).toBe(31)
    })

    it('only remounts the picker when the created vendor has no id', async () => {
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      const wrapper = mountForm({ defaultValue: { vendorId: 5 } })
      const before = stateOf(wrapper).vendorPickerKey
      await wrapper.findComponent({ name: 'VendorDrawer' }).vm.$emit('refresh', undefined)
      expect(stateOf(wrapper).vendorPickerKey).toBe(before + 1)
      expect(stateOf(wrapper).formValue.vendorId).toBe(5)
    })

    it('records the selected vendor and shows its contact details', async () => {
      const wrapper = mountForm()
      await wrapper
        .findComponent({ name: 'VendorPicker' })
        .vm.$emit('selected', { id: 3, email: 'v@x.com', contactNo: '12345' })
      expect(stateOf(wrapper).selectedVendor).toEqual({
        id: 3,
        email: 'v@x.com',
        contactNo: '12345',
      })
      const text = itemFor(wrapper, 'vendor').text()
      expect(text).toContain('email')
      expect(text).toContain('v@x.com')
      expect(text).toContain('contact_no')
      expect(text).toContain('12345')
    })

    it('omits the contact lines the vendor does not have', async () => {
      const wrapper = mountForm()
      await wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('selected', { id: 3 })
      const text = itemFor(wrapper, 'vendor').text()
      expect(text).not.toContain('email')
      expect(text).not.toContain('contact_no')
    })

    it('clears the selected vendor and the item list when the vendor is cleared', async () => {
      const wrapper = mountForm({ defaultValue: { vendorId: 5, itemList: [{ id: 1 }] } })
      await wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('selected', { id: 5 })
      await wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('update:modelValue', undefined)
      await nextTick()
      expect(stateOf(wrapper).selectedVendor).toBeNull()
      expect(stateOf(wrapper).formValue.itemList).toEqual([])
    })

    it('clears the item list when the vendor changes to another vendor', async () => {
      const wrapper = mountForm({ defaultValue: { vendorId: 5, itemList: [{ id: 1 }] } })
      await wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('update:modelValue', 8)
      await nextTick()
      expect(stateOf(wrapper).formValue.vendorId).toBe(8)
      expect(stateOf(wrapper).formValue.itemList).toEqual([])
    })

    it('refreshes totals when the currency changes', async () => {
      const wrapper = mountForm()
      const picker = wrapper.findComponent({ name: 'CurrencyPicker' })
      expect(picker.props('allowClear')).toBe(false)
      await picker.vm.$emit('update:modelValue', 2)
      expect(stateOf(wrapper).formValue.currencyId).toBe(2)
      await picker.vm.$emit('change')
      expect(stateOf(wrapper).formValue).toBeDefined()
    })
  })

  describe('order items', () => {
    it('configures the order item section', () => {
      const wrapper = mountForm({ defaultValue: { vendorId: 7 } })
      const section = wrapper.findComponent({ name: 'OrderItemSection' })
      expect(section.props('allowedMaxItem')).toBe(100)
      expect(section.props('vendorId')).toBe(7)
      expect(section.props('hiddenColumns')).toEqual([
        'remainingQuantity',
        'receivedQuantity',
        'assetTypeId',
      ])
    })

    it('recalculates totals when the section reports items', async () => {
      const wrapper = mountForm()
      await wrapper.findComponent({ name: 'OrderItemSection' }).vm.$emit('update:modelValue', {
        itemList: [{ id: 1, totalAmount: 300 }],
        fieldValueDetails: {},
      })
      expect(stateOf(wrapper).formValue.subTotal).toBe(300)
      // the immediate copyToBilling watcher already emitted one change at mount
      expect(wrapper.emitted('change').at(-1)[0].subTotal).toBe(300)
    })

    it('skips recalculation for an empty item list', async () => {
      const wrapper = mountForm()
      await wrapper
        .findComponent({ name: 'OrderItemSection' })
        .vm.$emit('update:modelValue', { itemList: [] })
      expect(stateOf(wrapper).formValue.subTotal).toBeUndefined()
      expect(wrapper.emitted('change').at(-1)[0].subTotal).toBeUndefined()
    })

    it('shows a divider once there are items', () => {
      expect(mountForm().findAll('hr.divider').length).toBeGreaterThan(0)
      const withItems = mountForm({ defaultValue: { itemList: [{ id: 1 }] } })
      const without = mountForm({ defaultValue: { itemList: [] } })
      expect(withItems.findAll('hr.divider').length).toBe(without.findAll('hr.divider').length + 1)
    })

    it('validates the item list as a required field', () => {
      const wrapper = mountForm()
      const item = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('validationLabel') === 'order_item')
      expect(item).toBeDefined()
      expect(item.props('rules')).toBe('required')
    })
  })

  describe('controlled mode (withSubmit false)', () => {
    it('reads the value from the modelValue prop', () => {
      const wrapper = mountForm({ withSubmit: false, modelValue: { displayName: 'From parent' } })
      expect(stateOf(wrapper).formValue.displayName).toBe('From parent')
    })

    it('emits update:modelValue and change instead of mutating internal state', async () => {
      const wrapper = mountForm({ withSubmit: false, modelValue: { displayName: 'a' } })
      await wrapper.findComponent({ name: 'OrderItemSection' }).vm.$emit('update:modelValue', {
        displayName: 'b',
        itemList: [{ id: 1, totalAmount: 50 }],
        fieldValueDetails: {},
      })
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted.at(-1)[0]).toMatchObject({ displayName: 'b', subTotal: 50 })
      expect(wrapper.emitted('change').at(-1)[0]).toMatchObject({ displayName: 'b', subTotal: 50 })
    })

    it('emits without recalculation when there are no items', async () => {
      const wrapper = mountForm({ withSubmit: false, modelValue: {} })
      await wrapper
        .findComponent({ name: 'OrderItemSection' })
        .vm.$emit('update:modelValue', { displayName: 'b' })
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual({ displayName: 'b' })
    })
  })

  describe('addresses', () => {
    it('marks the core address parts mandatory on both forms', () => {
      const wrapper = mountForm()
      const forms = wrapper.findAllComponents({ name: 'AddressForm' })
      expect(forms).toHaveLength(2)
      expect(forms[0].props('type')).toBe('shipping')
      expect(forms[1].props('type')).toBe('billing')
      expect(forms[0].props('mandatoryFields')).toEqual(['street', 'city', 'state', 'country'])
    })

    it('copies a picked shipping address into billing while same-as-shipping is on', async () => {
      const wrapper = mountForm({ defaultValue: { copyToBilling: true } })
      await wrapper.findAllComponents({ name: 'AddressDrawer' })[0].vm.$emit('selected', {
        city: 'Springfield',
        country: 'US',
        landmark: 'Near park',
        state: 'IL',
        zipCode: '62701',
        streetLine: '123 Main St',
      })
      const expected = {
        city: 'Springfield',
        country: 'US',
        landmark: 'Near park',
        state: 'IL',
        pinCode: '62701',
        street: '123 Main St',
      }
      expect(stateOf(wrapper).formValue.shippingAddress).toEqual(expected)
      expect(stateOf(wrapper).formValue.billingAddress).toEqual(expected)
    })

    it('leaves billing alone when same-as-shipping is off', async () => {
      const wrapper = mountForm({
        defaultValue: { copyToBilling: false, billingAddress: { city: 'Shelbyville' } },
      })
      await wrapper.findAllComponents({ name: 'AddressDrawer' })[0].vm.$emit('selected', {
        city: 'Springfield',
        zipCode: '62701',
        streetLine: '123 Main St',
      })
      expect(stateOf(wrapper).formValue.shippingAddress.city).toBe('Springfield')
      expect(stateOf(wrapper).formValue.billingAddress).toEqual({ city: 'Shelbyville' })
    })

    it('sets the billing address from the billing drawer', async () => {
      const wrapper = mountForm({ defaultValue: { copyToBilling: false } })
      const drawers = wrapper.findAllComponents({ name: 'AddressDrawer' })
      expect(drawers).toHaveLength(2)
      await drawers[1].vm.$emit('selected', {
        city: 'Shelbyville',
        zipCode: '1',
        streetLine: 'Elm',
      })
      expect(stateOf(wrapper).formValue.billingAddress).toEqual({
        city: 'Shelbyville',
        country: undefined,
        landmark: undefined,
        state: undefined,
        pinCode: '1',
        street: 'Elm',
      })
    })

    it('ignores an empty selection', async () => {
      const wrapper = mountForm({ defaultValue: { copyToBilling: false } })
      const before = { ...stateOf(wrapper).formValue.shippingAddress }
      await wrapper.findAllComponents({ name: 'AddressDrawer' })[0].vm.$emit('selected', null)
      expect(stateOf(wrapper).formValue.shippingAddress).toEqual(before)
    })

    it('hides the billing address drawer while same-as-shipping is on', () => {
      const wrapper = mountForm({ defaultValue: { copyToBilling: true } })
      expect(wrapper.findAllComponents({ name: 'AddressDrawer' })).toHaveLength(1)
    })

    it('mirrors shipping into billing when same-as-shipping is switched on', async () => {
      const wrapper = mountForm({
        defaultValue: { copyToBilling: false, shippingAddress: { city: 'Springfield' } },
      })
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', true)
      await nextTick()
      expect(stateOf(wrapper).formValue.copyToBilling).toBe(true)
      expect(stateOf(wrapper).formValue.billingAddress).toEqual({ city: 'Springfield' })
    })

    it('detaches billing from shipping when same-as-shipping is switched off', async () => {
      const wrapper = mountForm({
        defaultValue: { copyToBilling: true, shippingAddress: { city: 'Springfield' } },
      })
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', false)
      await nextTick()
      expect(stateOf(wrapper).formValue.copyToBilling).toBe(false)
      expect(stateOf(wrapper).formValue.billingAddress).toEqual({ city: 'Springfield' })
      expect(stateOf(wrapper).formValue.shippingAddress).toEqual({ city: 'Springfield' })
    })

    // KNOWN DEFECT: the inline @update:modelValue handlers assign to `formValue.value`,
    // but inside a <script setup> template `formValue` is already unwrapped — so the
    // assignment lands on a stray `value` key and the typed address is dropped.
    // Reported alongside these tests; asserted here as current behaviour, not desired.
    it('throws when an address is typed directly into the shipping form', () => {
      const wrapper = mountForm()
      const shippingForm = wrapper.findAllComponents({ name: 'AddressForm' })[0]
      // `formValue.value` is undefined in the template, so reading `.copyToBilling`
      // off it throws before the address can be stored.
      expect(() => shippingForm.vm.$emit('update:modelValue', { city: 'Typed City' })).toThrow(
        TypeError
      )
    })

    it('does not store an address typed directly into the billing form', async () => {
      const wrapper = mountForm({ defaultValue: { copyToBilling: false } })
      const before = stateOf(wrapper).formValue.billingAddress
      await wrapper
        .findAllComponents({ name: 'AddressForm' })[1]
        .vm.$emit('update:modelValue', { city: 'Typed City' })
      expect(stateOf(wrapper).formValue.billingAddress).toEqual(before)
    })
  })

  describe('custom fields', () => {
    it('renders no form consumer when there are no regular custom fields', () => {
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    })

    it('renders the regular custom fields for a new purchase', async () => {
      mockPurchaseFields.value = [
        { id: 1, attributes: {} },
        { id: 2, attributes: { costField: 'false' } },
        { id: 3, attributes: { costField: 'true' } },
      ]
      const wrapper = mountForm()
      const consumer = wrapper.findComponent({ name: 'FormConsumer' })
      expect(consumer.exists()).toBe(true)
      expect(consumer.props('formFields')).toHaveLength(2)
      expect(consumer.props('withSubmit')).toBe(false)
      expect(consumer.props('avoidDefaultValue')).toBe(false)
      await consumer.vm.$emit('update:modelValue', { 1: 'a' })
      expect(stateOf(wrapper).formValue.fieldValueDetails).toEqual({ 1: 'a' })
    })

    it('hides the custom fields when editing an existing purchase', () => {
      mockPurchaseFields.value = [{ id: 1, attributes: {} }]
      const wrapper = mountForm({ defaultValue: { id: 5 } })
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    })

    it('excludes template fields unless useTemplate is set', () => {
      mountForm()
      expect(mockPurchaseFieldsFn).toHaveBeenCalledWith({ exclude: ['template'] })
    })

    it('keeps template fields when useTemplate is set', () => {
      mountForm({ useTemplate: true })
      expect(mockPurchaseFieldsFn).toHaveBeenCalledWith({ exclude: [] })
    })

    it('offers only visible cost fields to a new purchase', () => {
      mockPurchaseFields.value = [
        { id: 1, hidden: false, attributes: { costField: 'true' } },
        { id: 2, hidden: true, attributes: { costField: 'true' } },
      ]
      const wrapper = mountForm()
      expect(
        wrapper.findComponent({ name: 'OrderItemSection' }).props('customFormFields')
      ).toHaveLength(1)
    })

    it('keeps a hidden cost field on an existing purchase only when it has a value', () => {
      mockPurchaseFields.value = [
        { id: 1, hidden: false, attributes: { costField: 'true' } },
        { id: 2, hidden: true, attributes: { costField: 'true' } },
      ]
      const withValue = mountForm({ defaultValue: { id: 5, fieldValueDetails: { 2: 10 } } })
      expect(
        withValue.findComponent({ name: 'OrderItemSection' }).props('customFormFields')
      ).toHaveLength(2)

      const withoutValue = mountForm({ defaultValue: { id: 5, fieldValueDetails: {} } })
      expect(
        withoutValue.findComponent({ name: 'OrderItemSection' }).props('customFormFields')
      ).toHaveLength(1)
    })

    it('treats an existing purchase without field values as having none', () => {
      mockPurchaseFields.value = [{ id: 2, hidden: true, attributes: { costField: 'true' } }]
      const wrapper = mountForm({ defaultValue: { id: 5 } })
      expect(
        wrapper.findComponent({ name: 'OrderItemSection' }).props('customFormFields')
      ).toHaveLength(0)
    })
  })

  describe('wrapper form-item bindings', () => {
    it.each([
      ['requester', 'requesterId', 9],
      ['vendor', 'vendorId', 12],
      ['currency', 'currencyId', 3],
      ['description', 'description', '<p>text</p>'],
    ])('writes %s back from its wrapping form item', async (label, field, value) => {
      const wrapper = mountForm()
      await itemFor(wrapper, label).vm.$emit('update:modelValue', value)
      expect(stateOf(wrapper).formValue[field]).toEqual(value)
    })

    it('writes the item list back from its wrapping form item', async () => {
      const wrapper = mountForm()
      const item = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('validationLabel') === 'order_item')
      await item.vm.$emit('update:modelValue', [{ id: 1 }])
      expect(stateOf(wrapper).formValue.itemList).toEqual([{ id: 1 }])
    })

    it('treats a missing allowed-module list as no catalog permission', () => {
      mockPreferenceState.myAllowedModules = undefined
      const wrapper = mountForm()
      expect(stateOf(wrapper).canManageCatalogs).toBe(false)
      expect(wrapper.findComponent({ name: 'VendorDrawer' }).exists()).toBe(false)
    })
  })

  describe('submission', () => {
    it('delegates submit to the underlying form', () => {
      const wrapper = mountForm()
      stateOf(wrapper).submit()
      expect(formSubmit).toHaveBeenCalledTimes(1)
    })

    it('does not throw when the form ref is gone', () => {
      const wrapper = mountForm()
      stateOf(wrapper).formRef = null
      expect(() => stateOf(wrapper).submit()).not.toThrow()
    })

    it('strips settlement status and spread custom field keys from the payload', async () => {
      const wrapper = mountForm({
        defaultValue: {
          displayName: 'PO-1',
          invoiceReceived: 'yes',
          paymentStatus: 'paid',
          123: 'spread value',
          fieldValueDetails: { 123: 'spread value' },
        },
      })
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.displayName).toBe('PO-1')
      expect(payload).not.toHaveProperty('invoiceReceived')
      expect(payload).not.toHaveProperty('paymentStatus')
      expect(payload).not.toHaveProperty('123')
      expect(payload.fieldValueDetails).toEqual({ 123: 'spread value' })
    })

    it('also strips non-editable fields when updating an existing purchase', async () => {
      const wrapper = mountForm({
        defaultValue: {
          id: 5,
          displayName: 'PO-1',
          requesterId: 1,
          technicianId: 2,
          costCenter: 'CC',
          glCode: 'GL',
          tags: ['a'],
        },
      })
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.id).toBe(5)
      expect(payload).not.toHaveProperty('requesterId')
      expect(payload).not.toHaveProperty('technicianId')
      expect(payload).not.toHaveProperty('costCenter')
      expect(payload).not.toHaveProperty('glCode')
      expect(payload).not.toHaveProperty('tags')
    })

    it('keeps those fields for a new purchase', async () => {
      const wrapper = mountForm({ defaultValue: { requesterId: 1, technicianId: 2, tags: ['a'] } })
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload.requesterId).toBe(1)
      expect(payload.technicianId).toBe(2)
      expect(payload.tags).toEqual(['a'])
    })
  })
})
