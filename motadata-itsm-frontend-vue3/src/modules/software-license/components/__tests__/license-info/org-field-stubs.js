// Shared stubs for the Location / Department / Vendor / Company License Info tests.
import { h } from 'vue'

export const pickerStub = (cls) => ({
  props: ['modelValue'],
  render() {
    return h('div', { class: cls, 'data-value': this.modelValue })
  },
})

const wrap = (tag = 'div') => ({
  render() {
    return h(tag, this.$slots.default?.())
  },
})

export const stubs = {
  FlotoForm: {
    emits: ['submit'],
    render() {
      return h('form', [
        this.$slots.default?.(),
        h('button', { class: 'do-submit', type: 'button', onClick: () => this.$emit('submit') }),
        this.$slots.submit?.(),
      ])
    },
  },
  FlotoFormItem: wrap(),
  FlotoFormItemReadOnly: {
    render() {
      return h('div', [this.$slots.label?.(), this.$slots.default?.()])
    },
  },
  FlotoDatePicker: true,
  FlotoTagsPicker: true,
  MInputGroup: wrap(),
  MInputNumber: true,
  MDivider: true,
  MButton: {
    emits: ['click'],
    render() {
      return h(
        'button',
        { class: 'm-button', onClick: () => this.$emit('click') },
        this.$slots.default?.()
      )
    },
  },
  MRow: wrap(),
  MCol: wrap(),
  MTooltip: true,
  MIcon: true,
  FlotoLocationPicker: pickerStub('location-picker'),
  FlotoDepartmentPicker: pickerStub('department-picker'),
}

// Global Floto*/M* components are app-registered; register the stubs so they resolve here.
export const globalWith = (extra = {}) => {
  const all = { ...stubs, ...extra }
  return { components: all, stubs: all }
}

export const resource = {
  purchaseDate: 1,
  expiryDate: 2,
  cost: 100,
  currencyId: 1,
  purchaseCount: 3,
  version: '1.0',
  licenseKeys: ['K'],
  locationId: 7,
  departmentId: 2,
  vendorId: 5,
  companyId: 9,
  other: 'ignored',
}

export const valueOf = (wrapper, cls) => wrapper.find(`.${cls}`).attributes('data-value')
