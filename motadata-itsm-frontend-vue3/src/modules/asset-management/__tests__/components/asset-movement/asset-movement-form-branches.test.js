import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    fields: ref([]),
    rtl: ref(false),
    named: (name, props = []) => ({ default: { name, props, template: '<i />' } }),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    get asset_movementForm() {
      return { value: { fields: h.fields.value } }
    },
  }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: h.rtl }) }))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetTypeOptions: () => [{ key: 'hardware', text: 'Hardware' }],
}))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement' } }))
vi.mock('@/components/address-form.vue', () => h.named('AddressForm', ['modelValue']))
vi.mock('@/components/data-picker/asset-movement-returnable-time-picker.vue', () =>
  h.named('AssetMovementReturnableTypePicker', ['modelValue', 'type'])
)
vi.mock('@/components/data-picker/vendor-picker.vue', () =>
  h.named('VendorPicker', ['modelValue', 'disabled'])
)
vi.mock('@/components/form-consumer.vue', () =>
  h.named('FormConsumer', [
    'modelValue',
    'moduleName',
    'formFields',
    'avoidDefaultValue',
    'disabled',
  ])
)
vi.mock('@/components/item-creation-forms/vendor-drawer.vue', () => h.named('VendorDrawer'))
vi.mock('../../../components/asset-movement/asset-selection-component.vue', () =>
  h.named('AssetSelectionComponent', [
    'modelValue',
    'assetType',
    'hiddenColumns',
    'type',
    'movement',
  ])
)

import AssetMovementForm from '../../../components/asset-movement/asset-movement-form.vue'

const validate = vi.fn()
const formSubmit = vi.fn()
const pass = (name, props = []) => ({ name, props, template: '<div><slot /></div>' })
const picker = (name, props = ['modelValue', 'disabled']) => ({
  name,
  props,
  emits: ['update:modelValue'],
  template: '<i />',
})
const stubs = {
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    methods: {
      submit() {
        formSubmit()
        this.$emit('submit')
      },
    },
    template: '<form><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['id', 'rules', 'label', 'placeholder', 'modelValue', 'validationLabel'],
    methods: { validate },
    template: '<div><slot /></div>',
  },
  MRow: pass('MRow'),
  MCol: pass('MCol'),
  MDivider: { template: '<hr />' },
  FlotoRequesterPicker: picker('FlotoRequesterPicker'),
  FlotoLocationPicker: picker('FlotoLocationPicker'),
  FlotoDepartmentPicker: picker('FlotoDepartmentPicker'),
  FlotoDatePicker: picker('FlotoDatePicker', ['modelValue', 'minDate']),
  FlotoDropdownPicker: picker('FlotoDropdownPicker', ['modelValue', 'disabled', 'options']),
  FlotoAttachment: picker('FlotoAttachment', ['modelValue']),
}

const mountForm = (defaultValue = {}, props = {}) =>
  shallowMount(AssetMovementForm, {
    props: { defaultValue: { movementType: 'send_to_repair', ...defaultValue }, ...props },
    global: { stubs },
  })
const item = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

describe('asset-movement-form', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.fields.value = []
    h.rtl.value = false
  })

  it('shows the movement type in the heading', () => {
    expect(mountForm({ movementType: 'asset_transfer' }).find('h5').text()).toBe(
      'movement_type - asset_transfer'
    )
  })

  describe('location fields per movement type', () => {
    it.each([
      ['send_to_repair', 'from_location', true, 'to_location_to_repair', false],
      ['return_from_repair', 'from_location_from_repair', false, 'to_location', true],
    ])('%s', (type, fromLabel, fromReq, toLabel, toReq) => {
      const w = mountForm({ movementType: type })
      const from = item(w, 'from-location-picker')
      const to = item(w, 'to-location-picker')
      expect(from.props('label')).toBe(fromLabel)
      expect(from.props('rules')).toEqual({ required: fromReq })
      expect(to.props('label')).toBe(toLabel)
      expect(to.props('rules')).toEqual({ required: toReq })
      expect(item(w, 'location-department-group-validator')).toBeUndefined()
      expect(item(w, 'from-department-picker')).toBeUndefined()
    })

    it.each([
      ['send_to_repair', { id: 1 }, [true, false]],
      ['send_to_repair', {}, [false, false]],
      ['return_from_repair', { id: 1 }, [false, true]],
      ['return_from_repair', {}, [false, false]],
    ])('%s with %j disables [from, to] = %j', (type, extra, [fromD, toD]) => {
      const w = mountForm({ movementType: type, ...extra })
      const pickers = w.findAllComponents({ name: 'FlotoLocationPicker' })
      expect(pickers[0].props('disabled')).toBe(fromD)
      expect(pickers[1].props('disabled')).toBe(toD)
    })

    it('asset transfer renders the grouped location/department section instead', () => {
      const w = mountForm({ movementType: 'asset_transfer' })
      ;[
        'from-location-picker',
        'to-location-picker',
        'from-department-picker',
        'to-department-picker',
        'location-department-group-validator',
      ].forEach((id) => expect(item(w, id)).toBeDefined())
      expect(item(w, 'from-location-picker').props('rules')).toBeUndefined()
      expect(item(w, 'location-department-group-validator').props('rules')).toBe('required')
    })
  })

  describe('location/department group value', () => {
    it.each([
      ['nothing filled', {}, ''],
      ['both locations', { fromLocation: 1, toLocation: 2 }, 'filled'],
      ['only from location', { fromLocation: 1 }, ''],
      ['only to location', { toLocation: 1 }, ''],
      ['both departments', { fromDepartment: 1, toDepartment: 2 }, 'filled'],
      ['only from department', { fromDepartment: 1 }, ''],
      ['only to department', { toDepartment: 1 }, ''],
      ['locations but half departments', { fromLocation: 1, toLocation: 2, fromDepartment: 3 }, ''],
      [
        'all four',
        { fromLocation: 1, toLocation: 2, fromDepartment: 3, toDepartment: 4 },
        'filled',
      ],
    ])('%s -> %j', (_, vals, expected) => {
      const w = mountForm({ movementType: 'asset_transfer', ...vals })
      expect(item(w, 'location-department-group-validator').props('modelValue')).toBe(expected)
    })

    it.each([
      ['from location only', { fromLocation: 1 }, 'to_location'],
      ['to location only', { toLocation: 1 }, 'from_location'],
      ['from department only', { fromDepartment: 1 }, 'to_department'],
      ['to department only', { toDepartment: 1 }, 'from_department'],
      ['nothing', {}, 'location_or_department'],
      ['complete pairs', { fromLocation: 1, toLocation: 2 }, 'location_or_department'],
    ])('validation label for %s', (_, vals, label) => {
      const w = mountForm({ movementType: 'asset_transfer', ...vals })
      expect(item(w, 'location-department-group-validator').props('validationLabel')).toBe(label)
    })

    it('re-validates the group after a field changes', async () => {
      const w = mountForm({ movementType: 'asset_transfer' })
      expect(validate).not.toHaveBeenCalled()
      w.findAllComponents({ name: 'FlotoLocationPicker' })[0].vm.$emit('update:modelValue', 5)
      await flushPromises()
      expect(validate).toHaveBeenCalledTimes(1)
    })
  })

  describe('returnable type and expected date', () => {
    it.each([
      ['send_to_repair', 'returnable', true],
      ['send_to_repair', 'temporary_transfer', true],
      ['asset_transfer', 'temporary_transfer', true],
      ['asset_transfer', 'permanent', false],
      ['send_to_repair', 'permanent', false],
      ['return_from_repair', 'returnable', false],
      ['send_to_repair', undefined, false],
    ])('%s + %s -> expected date shown: %s', (type, returnableType, shown) => {
      const w = mountForm({ movementType: type, returnableType })
      expect(!!item(w, 'expected-date-picker')).toBe(shown)
    })

    it('expected date cannot precede the movement date', () => {
      const w = mountForm({ returnableType: 'returnable', movementDate: 1234 })
      const dates = w.findAllComponents({ name: 'FlotoDatePicker' })
      expect(dates[1].props('minDate')).toBe(1234)
    })

    it('returnable picker gets the movement type', () => {
      const w = mountForm({ movementType: 'return_from_repair' })
      expect(w.findComponent({ name: 'AssetMovementReturnableTypePicker' }).props('type')).toBe(
        'return_from_repair'
      )
    })
  })

  describe('edit mode locks', () => {
    it.each([
      [{ id: 3 }, true],
      [{}, false],
    ])('%j -> requester/asset type/vendor disabled=%s', (extra, disabled) => {
      const w = mountForm(extra)
      expect(w.findComponent({ name: 'FlotoRequesterPicker' }).props('disabled')).toBe(disabled)
      expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('disabled')).toBe(disabled)
      expect(w.findComponent({ name: 'VendorPicker' }).props('disabled')).toBe(disabled)
      expect(w.findComponent({ name: 'VendorDrawer' }).exists()).toBe(!disabled)
    })
  })

  describe('vendor section', () => {
    it('is hidden for asset transfer', () => {
      const w = mountForm({ movementType: 'asset_transfer' })
      expect(w.findComponent({ name: 'VendorPicker' }).exists()).toBe(false)
    })

    it.each([
      ['ltr', false, 'right'],
      ['rtl', true, 'left'],
    ])('drawer sits on the %s edge', (_, rtl, side) => {
      h.rtl.value = rtl
      const w = mountForm()
      expect(w.findComponent({ name: 'VendorDrawer' }).attributes('style')).toContain(`${side}: 0`)
    })

    it('selecting a vendor fills email and contact number', async () => {
      const w = mountForm({ remark: 'keep' })
      w.findComponent({ name: 'VendorPicker' }).vm.$emit('selected', {
        email: 'v@x.io',
        contactNo: '123',
      })
      await flushPromises()
      expect(item(w, 'email-input').props('modelValue')).toBe('v@x.io')
      expect(item(w, 'contact-no-input').props('modelValue')).toBe('123')
      expect(item(w, 'remark-picker').props('modelValue')).toBe('keep')
    })
  })

  describe('validation rules', () => {
    it.each([
      ['requester-id-picker', 'required'],
      ['reference-number-input', 'max:100'],
      ['movement-date-picker', 'required'],
      ['returnable-type-picker', 'required'],
      ['asset-type-picker', 'required'],
      ['remark-picker', 'max:255'],
      ['vendor-id-pikcer', 'required|nonzero'],
      ['email-input', 'email'],
      ['contact-no-input', 'new_contact_number'],
    ])('%s -> %s', (id, rules) => {
      expect(item(mountForm(), id).props('rules')).toBe(rules)
    })

    it('movement date cannot be in the past', () => {
      vi.useFakeTimers().setSystemTime(5000)
      const w = mountForm()
      vi.useRealTimers()
      expect(w.findAllComponents({ name: 'FlotoDatePicker' })[0].props('minDate')).toBe(5000)
    })
  })

  describe('asset selection', () => {
    it('is absent until an asset type is chosen', () => {
      expect(mountForm().findComponent({ name: 'AssetSelectionComponent' }).exists()).toBe(false)
      expect(item(mountForm(), 'asset-ids-input')).toBeUndefined()
    })

    it('appears with the asset type and movement once chosen', async () => {
      const w = mountForm({ type: 'x' })
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'hardware')
      await flushPromises()
      const sel = w.findComponent({ name: 'AssetSelectionComponent' })
      expect(sel.props('assetType')).toBe('hardware')
      expect(sel.props('type')).toBe('x')
      expect(sel.props('movement')).toMatchObject({ movementType: 'send_to_repair' })
      expect(item(w, 'asset-ids-input').props('rules')).toBe('required')
    })

    it('forwards hidden columns', () => {
      const w = mountForm({ assetType: 'hardware' }, { hiddenColumns: ['a'] })
      expect(w.findComponent({ name: 'AssetSelectionComponent' }).props('hiddenColumns')).toEqual([
        'a',
      ])
    })
  })

  describe('custom fields', () => {
    const field = (movementType, extra = {}) => ({
      moduleName: 'asset_movement',
      attributes: { movementType },
      ...extra,
    })

    it.each([
      ['matching type', [field(['send_to_repair'])], 1],
      ['other type', [field(['asset_transfer'])], 0],
      ['other module', [field(['send_to_repair'], { moduleName: 'ticket' })], 0],
      ['no attributes', [{ moduleName: 'asset_movement' }], 0],
      ['attributes without types', [{ moduleName: 'asset_movement', attributes: {} }], 0],
      ['no fields', [], 0],
    ])('%s', (_, fields, count) => {
      h.fields.value = fields
      const consumer = mountForm().findComponent({ name: 'FormConsumer' })
      expect(consumer.exists()).toBe(count > 0)
      if (count) expect(consumer.props('formFields')).toHaveLength(count)
    })

    it.each([
      [{ id: 1 }, true],
      [{}, false],
    ])('avoids default values only when editing %j', (extra, avoid) => {
      h.fields.value = [field(['send_to_repair'])]
      expect(
        mountForm(extra).findComponent({ name: 'FormConsumer' }).props('avoidDefaultValue')
      ).toBe(avoid)
    })

    it('merges changed custom values into the form (submit mode)', async () => {
      h.fields.value = [field(['send_to_repair'])]
      const w = mountForm({ fieldValueDetails: { a: 1 } })
      w.findComponent({ name: 'FormConsumer' }).vm.$emit('change', { b: 2 })
      await flushPromises()
      expect(w.findComponent({ name: 'FormConsumer' }).props('modelValue')).toEqual({ a: 1, b: 2 })
      w.find('form').trigger('submit')
    })

    it('emits change with the merged value when embedded without submit', () => {
      h.fields.value = [field(['send_to_repair'])]
      const w = mountForm({ fieldValueDetails: { a: 1 } }, { withSubmit: false, disabled: true })
      const consumer = w.findComponent({ name: 'FormConsumer' })
      expect(consumer.props('disabled')).toBe(true)
      consumer.vm.$emit('change', { b: 2 })
      expect(w.emitted('change')[0][0]).toEqual({
        movementType: 'send_to_repair',
        fieldValueDetails: { a: 1, b: 2 },
        b: 2,
      })
    })
  })

  describe('value source', () => {
    it('submit mode edits a local copy, not the prop', async () => {
      const defaultValue = { movementType: 'send_to_repair', referenceNumber: 'a' }
      const w = shallowMount(AssetMovementForm, { props: { defaultValue }, global: { stubs } })
      expect(item(w, 'reference-number-input').props('modelValue')).toBe('a')
      item(w, 'reference-number-input').vm.$emit('update:modelValue', 'b')
      await flushPromises()
      expect(item(w, 'reference-number-input').props('modelValue')).toBe('b')
      expect(defaultValue.referenceNumber).toBe('a')
    })

    it('embedded mode reads straight from defaultValue', () => {
      const w = mountForm({ referenceNumber: 'z' }, { withSubmit: false })
      expect(item(w, 'reference-number-input').props('modelValue')).toBe('z')
    })
  })

  describe('submission', () => {
    it('emits submit with the current movement', async () => {
      const w = mountForm({ requesterId: 4 })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(w.emitted('submit')[0][0]).toMatchObject({
        movementType: 'send_to_repair',
        requesterId: 4,
      })
    })

    it('exposed submit triggers the inner form submit', () => {
      const w = mountForm()
      w.vm.submit()
      expect(formSubmit).toHaveBeenCalledTimes(1)
      expect(w.emitted('submit')).toHaveLength(1)
    })
  })
})
