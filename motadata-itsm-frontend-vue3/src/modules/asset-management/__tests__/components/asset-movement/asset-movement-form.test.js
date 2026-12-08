import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises, config } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    asset_movementForm: { value: { fields: [] } },
    vendorForm: { value: { fields: [] } },
  })),
  // The vendor drawer's vendor-catalog-form.vue loads its form on mount.
  useFormMethods: vi.fn(() => ({ fetchVendorForm: vi.fn(() => Promise.resolve()) })),
}))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetTypeOptions: vi.fn(() => [{ key: 'asset', text: 'Asset' }]),
  returnableTypeOptions: vi.fn(() => [
    { id: 'returnable', key: 'returnable', text: 'Returnable' },
    { id: 'non_returnable', key: 'non_returnable', text: 'Non Returnable' },
  ]),
  transferTypeOptions: vi.fn(() => [
    { id: 'temporary_transfer', key: 'temporary_transfer', text: 'Temporary Transfer' },
    { id: 'permanent_transfer', key: 'permanent_transfer', text: 'Permanent Transfer' },
  ]),
}))
vi.mock('@/constants', () => ({
  default: { ASSET_MOVEMENT: 'asset_movement' },
}))

import { useFormComputed } from '@/state/form/helpers'

// The full mounts render the shared address-form.vue, whose template still calls the
// global $t; this file installs no i18n plugin.
config.global.mocks = { ...config.global.mocks, $t: (k) => k, $tc: (k) => k }

import AssetMovementForm from '../../../components/asset-movement/asset-movement-form.vue'

describe('AssetMovementForm', () => {
  const defaultValue = {
    movementType: 'send_to_repair',
    requesterId: 0,
    fromLocation: null,
    toLocation: null,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetMovementForm, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts defaultValue prop', () => {
    const wrapper = shallowMount(AssetMovementForm, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('defaultValue')).toEqual(defaultValue)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(AssetMovementForm, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('defaults withSubmit to true', () => {
    const wrapper = shallowMount(AssetMovementForm, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('withSubmit')).toBe(true)
  })

  it('defaults processing to false', () => {
    const wrapper = shallowMount(AssetMovementForm, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('processing')).toBe(false)
  })

  // Custom-field typing replaces movement; the field list must not rebuild.
  describe('customFields while typing', () => {
    // At least one field, so the filter actually reads movementType.
    const repairField = {
      id: 7,
      moduleName: 'asset_movement',
      attributes: { movementType: ['send_to_repair', 'return_from_repair'] },
    }
    const mountState = () => {
      useFormComputed.mockReturnValueOnce({
        asset_movementForm: { value: { fields: [repairField] } },
      })
      return shallowMount(AssetMovementForm, {
        props: { defaultValue },
        global: { plugins: [createPinia()] },
      }).vm.$.setupState
    }

    it('is not rebuilt when only a custom field changes', () => {
      const state = mountState()
      const before = state.customFields
      state.handleFieldValueDetailsChange({ 501: 'typed' })
      expect(state.customFields).toBe(before)
    })

    it('is rebuilt when the movement type changes', () => {
      const state = mountState()
      const before = state.customFields
      state.handleFieldValueDetailsChange({ movementType: 'return_from_repair' })
      expect(state.customFields).not.toBe(before)
    })
  })
})

// TFS-40794 — AJINOMOTO: Location/Department grouped mandatory indicator on Asset Transfer
describe('AssetMovementForm — Location/Department group (TFS-40794)', () => {
  const mountWith = (movementType) =>
    shallowMount(AssetMovementForm, {
      props: {
        defaultValue: {
          movementType,
          requesterId: 0,
          fromLocation: null,
          toLocation: null,
          fromDepartment: null,
          toDepartment: null,
        },
      },
      global: { plugins: [createPinia()] },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders the bordered Location/Department group only for asset_transfer', () => {
    expect(mountWith('asset_transfer').find('.location-department-group').exists()).toBe(true)
    expect(mountWith('send_to_repair').find('.location-department-group').exists()).toBe(false)
    expect(mountWith('return_from_repair').find('.location-department-group').exists()).toBe(false)
  })

  it('shows group-level mandatory asterisk and the hint text for asset_transfer', () => {
    const wrapper = mountWith('asset_transfer')
    // exactly one group-level required marker (not per-field)
    expect(wrapper.findAll('.required-form-item')).toHaveLength(1)
    // group label + one-liner hint both present on load
    expect(wrapper.text()).toContain('location_department')
    expect(wrapper.text()).toContain('location_department_hint')
  })

  it('groups all four location/department pickers for asset_transfer', () => {
    const wrapper = mountWith('asset_transfer')
    const group = wrapper.find('.location-department-group')
    expect(group.find('#from-location-picker').exists()).toBe(true)
    expect(group.find('#to-location-picker').exists()).toBe(true)
    expect(group.find('#from-department-picker').exists()).toBe(true)
    expect(group.find('#to-department-picker').exists()).toBe(true)
  })

  it('puts no group-level asterisk and no department fields for repair movement types', () => {
    const wrapper = mountWith('send_to_repair')
    expect(wrapper.find('.required-form-item').exists()).toBe(false)
    expect(wrapper.find('#from-department-picker').exists()).toBe(false)
    expect(wrapper.find('#to-department-picker').exists()).toBe(false)
    // location fields still render outside the group
    expect(wrapper.find('#from-location-picker').exists()).toBe(true)
    expect(wrapper.find('#to-location-picker').exists()).toBe(true)
  })
})

describe('AssetMovementForm — interactions', () => {
  const formSubmit = vi.fn()
  const validate = vi.fn()
  const stubs = () => {
    const mk = (name) => ({
      name,
      props: ['modelValue'],
      emits: ['update:modelValue'],
      methods: { validate },
      template: '<div><slot /></div>',
    })
    return {
      FlotoForm: {
        name: 'FlotoForm',
        emits: ['submit'],
        methods: { submit: formSubmit },
        template: '<form><slot /><slot name="submit" /></form>',
      },
      FlotoFormItem: mk('FlotoFormItem'),
      FlotoRequesterPicker: mk('FlotoRequesterPicker'),
      FlotoLocationPicker: mk('FlotoLocationPicker'),
      FlotoDepartmentPicker: mk('FlotoDepartmentPicker'),
      FlotoDatePicker: mk('FlotoDatePicker'),
      FlotoDropdownPicker: mk('FlotoDropdownPicker'),
      FlotoAttachment: mk('FlotoAttachment'),
    }
  }
  const mountForm = (defaultValue, props = {}) =>
    mount(AssetMovementForm, {
      props: { defaultValue, ...props },
      global: { plugins: [createPinia()], stubs: stubs() },
    })
  const emitAll = (wrapper, name, value) =>
    wrapper.findAllComponents({ name }).forEach((c) => c.vm.$emit('update:modelValue', value))

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    useFormComputed.mockReturnValue({
      asset_movementForm: { value: { fields: [] } },
      vendorForm: { value: { fields: [] } },
    })
  })

  it('writes every picker/input v-model into the submitted movement', async () => {
    const wrapper = mountForm({
      movementType: 'send_to_repair',
      returnableType: 'returnable',
      assetType: 'hardware',
    })
    emitAll(wrapper, 'FlotoRequesterPicker', 11)
    emitAll(wrapper, 'FlotoLocationPicker', 22)
    emitAll(wrapper, 'FlotoDatePicker', 333)
    emitAll(wrapper, 'FlotoAttachment', ['a.txt'])
    emitAll(wrapper, 'ReturnableTypePicker', 'temporary_transfer')
    emitAll(wrapper, 'FlotoDropdownPicker', 'software')
    emitAll(wrapper, 'AddressForm', { city: 'X' })
    emitAll(wrapper, 'AssetSelectionComponent', [1, 2])
    for (const item of wrapper.findAllComponents({ name: 'FlotoFormItem' })) {
      item.vm.$emit('update:modelValue', 'form-item')
    }
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    const submitted = wrapper.emitted('submit')[0][0]
    expect(submitted).toMatchObject({
      requesterId: 'form-item',
      fromLocation: 'form-item',
      toLocation: 'form-item',
      movementDate: 'form-item',
      returnableType: 'form-item',
      expectedDate: 'form-item',
      assetType: 'form-item',
      referenceNumber: 'form-item',
      remark: 'form-item',
      email: 'form-item',
      contactNo: 'form-item',
      assetIds: 'form-item',
    })
  })

  it('updates department and location fields for asset transfer', async () => {
    const wrapper = mountForm({ movementType: 'asset_transfer', assetType: 'hardware' })
    emitAll(wrapper, 'FlotoDepartmentPicker', 9)
    emitAll(wrapper, 'FlotoLocationPicker', 8)
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({
      fromDepartment: 9,
      toDepartment: 9,
      fromLocation: 8,
      toLocation: 8,
    })
  })

  it('shows the grouped validation label for the missing counterpart', async () => {
    const wrapper = mountForm({ movementType: 'asset_transfer', fromLocation: 1 })
    const validator = wrapper.find('#location-department-group-validator')
    expect(validator.exists()).toBe(true)
    const item = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('id') === 'location-department-group-validator')
    expect(item.attributes('validation-label')).toBe('to_location')
    expect(item.props('modelValue')).toBe('')
    await wrapper.setProps({ defaultValue: {} })
  })

  it.each([
    [{ toLocation: 1 }, 'from_location'],
    [{ fromDepartment: 1 }, 'to_department'],
    [{ toDepartment: 1 }, 'from_department'],
    [{}, 'location_or_department'],
  ])('derives validation label for %j', (extra, label) => {
    const wrapper = mountForm({ movementType: 'asset_transfer', ...extra })
    const item = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('id') === 'location-department-group-validator')
    expect(item.attributes('validation-label')).toBe(label)
  })

  it('marks the group filled when both counterparts are set', () => {
    const wrapper = mountForm({
      movementType: 'asset_transfer',
      fromLocation: 1,
      toLocation: 2,
    })
    const item = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('id') === 'location-department-group-validator')
    expect(item.props('modelValue')).toBe('filled')
  })

  it('fills email and contact from the selected vendor', async () => {
    const wrapper = mountForm({ movementType: 'send_to_repair' })
    wrapper
      .findComponent({ name: 'VendorPicker' })
      .vm.$emit('selected', { email: 'v@x.com', contactNo: '123' })
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ email: 'v@x.com', contactNo: '123' })
  })

  it('bumps the vendor render count when the vendor drawer refreshes', async () => {
    const wrapper = mountForm({ movementType: 'send_to_repair' })
    wrapper.findComponent({ name: 'VendorDrawer' }).vm.$emit('refresh')
    expect(wrapper.vm.$.setupState.vendorRenderCount).toBe(2)
  })

  it('hides the vendor drawer and disables pickers when editing', () => {
    const wrapper = mountForm({ movementType: 'send_to_repair', id: 4, assetType: 'hardware' })
    expect(wrapper.findComponent({ name: 'VendorDrawer' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'VendorPicker' }).attributes('disabled')).toBeDefined()
  })

  it('filters custom fields by movement type and merges their changes', async () => {
    useFormComputed.mockReturnValue({
      vendorForm: { value: { fields: [] } },
      asset_movementForm: {
        value: {
          fields: [
            {
              name: 'a',
              moduleName: 'asset_movement',
              attributes: { movementType: ['send_to_repair'] },
            },
            {
              name: 'b',
              moduleName: 'asset_movement',
              attributes: { movementType: ['asset_transfer'] },
            },
            { name: 'c', moduleName: 'other', attributes: { movementType: ['send_to_repair'] } },
            { name: 'd', moduleName: 'asset_movement' },
          ],
        },
      },
    })
    const wrapper = mountForm({ movementType: 'send_to_repair', fieldValueDetails: { old: 1 } })
    const consumer = wrapper.findComponent({ name: 'FormConsumer' })
    expect(consumer.props('formFields')).toEqual([expect.objectContaining({ name: 'a' })])
    consumer.vm.$emit('change', { cf: 'v' })
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({
      cf: 'v',
      fieldValueDetails: { old: 1, cf: 'v' },
    })
  })

  it('emits change instead of mutating when withSubmit is false', async () => {
    const defaultValue = { movementType: 'send_to_repair' }
    const wrapper = mountForm(defaultValue, { withSubmit: false })
    wrapper
      .findComponent({ name: 'VendorPicker' })
      .vm.$emit('selected', { email: 'e', contactNo: 'c' })
    await flushPromises()
    expect(wrapper.emitted('change')[0][0]).toMatchObject({ email: 'e', contactNo: 'c' })
  })

  it('submit() forwards to the inner form', () => {
    const wrapper = mountForm({ movementType: 'send_to_repair' })
    wrapper.vm.submit()
    expect(formSubmit).toHaveBeenCalled()
  })
})

describe('AssetMovementForm — group re-validation', () => {
  it('re-validates the group validator when a location/department changes', async () => {
    const validate = vi.fn()
    const wrapper = mount(AssetMovementForm, {
      props: { defaultValue: { movementType: 'asset_transfer' } },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFormItem: {
            name: 'FlotoFormItem',
            props: ['modelValue'],
            emits: ['update:modelValue'],
            methods: { validate },
            template: '<div><slot /></div>',
          },
        },
      },
    })
    wrapper.findAllComponents({ name: 'FlotoDepartmentPicker' })[0].vm.$emit('update:modelValue', 5)
    await flushPromises()
    expect(validate).toHaveBeenCalled()
  })
})
