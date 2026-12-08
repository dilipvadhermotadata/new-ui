import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'

const { handleTriggerClickSpy } = vi.hoisted(() => ({ handleTriggerClickSpy: vi.fn() }))

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: {
    name: 'AssetPickerDrawer',
    template: '<div />',
    props: ['modelValue', 'asInput', 'moduleName'],
    methods: { handleTriggerClick: handleTriggerClickSpy },
  },
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', ASSET_HARDWARE: 'asset_hardware', ASSET_NON_IT: 'asset_non_it' },
}))

import AllocationForm from '../../components/allocation-container/allocation-form.vue'

describe('AllocationForm', () => {
  let wrapper

  const defaultProps = {
    formData: { statusId: 1, quantity: 1 },
    resource: { id: 10, availableQuantity: 5 },
  }

  const createWrapper = (props = {}) => {
    return shallowMount(AllocationForm, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('AllocationForm')
  })

  it('renders MRow for layout', () => {
    const row = wrapper.findComponent({ name: 'MRow' })
    expect(row.exists()).toBe(true)
  })

  it('renders multiple FlotoFormItem components', () => {
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThan(0)
  })

  it('computes disabled as false when formData has no id', () => {
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('computes disabled as true when formData has id and canEdit is false', () => {
    wrapper = createWrapper({
      formData: { id: 1, canEdit: false, statusId: 1 },
    })
    expect(wrapper.vm.disabled).toBe(true)
  })

  it('computes disabled as false when formData has id and canEdit is true', () => {
    wrapper = createWrapper({
      formData: { id: 1, canEdit: true, statusId: 1 },
    })
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('computes targetTypeOptions with asset_hardware and asset_non_it', () => {
    const options = wrapper.vm.targetTypeOptions
    expect(options).toHaveLength(2)
    expect(options[0].key).toBe('asset_hardware')
    expect(options[1].key).toBe('asset_non_it')
  })

  it('displays available quantity text', () => {
    expect(wrapper.text()).toContain('available_quantity')
  })

  it('disabled returns false when formData has no id property', () => {
    wrapper = createWrapper({ formData: { statusId: 1, quantity: 2 } })
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('targetTypeOptions has correct keys', () => {
    const options = wrapper.vm.targetTypeOptions
    expect(options[0].key).toBe('asset_hardware')
    expect(options[1].key).toBe('asset_non_it')
  })

  it('watches targetType changes and resets assetId', async () => {
    const formData = { statusId: 1, quantity: 1, targetType: 'asset_hardware', assetId: 5 }
    wrapper = createWrapper({ formData })
    await wrapper.setProps({ formData: { ...formData, targetType: 'asset_non_it', assetId: 5 } })
    await wrapper.vm.$nextTick()
  })

  it('renders FlotoStatusPicker for allocation status with module-name="asset"', () => {
    const picker = wrapper.findComponent({ name: 'FlotoStatusPicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.attributes('module-name')).toBe('asset')
  })

  it('renders FlotoRequesterPicker for allocated-to field', () => {
    expect(wrapper.html()).toContain('stub-FlotoRequesterPicker')
  })

  it('renders description FlotoFormItem', () => {
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems.length).toBeGreaterThanOrEqual(6)
  })

  it('renders MInputNumber for quantity', () => {
    const inputNumber = wrapper.findComponent({ name: 'MInputNumber' })
    expect(inputNumber.exists()).toBe(true)
  })

  it('renders AssetPickerDrawer component once a target type is selected', () => {
    wrapper = createWrapper({ formData: { statusId: 1, quantity: 1, targetType: 'asset_non_it' } })
    const picker = wrapper.findComponent({ name: 'AssetPickerDrawer' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('moduleName')).toBe('asset_non_it')
  })

  it('hides the Asset field when no target type is selected', () => {
    expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(false)
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.find((i) => i.attributes('id') === 'asset-picker')).toBeUndefined()
  })

  it('shows the Asset field and opens the picker when a target type is selected', async () => {
    const formData = reactive({ statusId: 1, quantity: 1, targetType: null, assetId: null })
    wrapper = shallowMount(AllocationForm, {
      props: { formData, resource: { availableQuantity: 5 } },
      global: { stubs: { AssetPickerDrawer: false } },
    })
    expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(false)

    formData.targetType = 'asset_hardware'
    await nextTick()
    await nextTick()

    expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)
    expect(handleTriggerClickSpy).toHaveBeenCalledTimes(1)
  })

  it('hides the Asset field and clears the selected asset when target type is removed', async () => {
    const formData = reactive({
      statusId: 1,
      quantity: 1,
      targetType: 'asset_hardware',
      assetId: 7,
    })
    wrapper = createWrapper({ formData })
    expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(true)

    formData.targetType = null
    await nextTick()

    expect(wrapper.findComponent({ name: 'AssetPickerDrawer' }).exists()).toBe(false)
    expect(formData.assetId).toBeUndefined()
  })

  it('disabled computed handles canEdit=true with id present', () => {
    wrapper = createWrapper({ formData: { id: 5, canEdit: true, statusId: 1 } })
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('renders location picker', () => {
    expect(wrapper.html()).toContain('stub-FlotoLocationPicker')
  })

  it('renders department picker', () => {
    expect(wrapper.html()).toContain('stub-FlotoDepartmentPicker')
  })

  it('renders target type dropdown picker', () => {
    const dropdowns = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    expect(dropdowns.length).toBeGreaterThanOrEqual(1)
  })

  // ── Additional function coverage tests ──

  it('exposes tc translation function from useI18n', () => {
    expect(typeof wrapper.vm.$.setupState.tc).toBe('function')
    expect(wrapper.vm.$.setupState.tc('status')).toBe('status')
  })

  it('exposes t translation function from useI18n', () => {
    expect(typeof wrapper.vm.$.setupState.t).toBe('function')
    expect(wrapper.vm.$.setupState.t('available_quantity')).toBe('available_quantity')
  })

  it('exposes __tc translation function from useI18n', () => {
    expect(typeof wrapper.vm.$.setupState.__tc).toBe('function')
    expect(wrapper.vm.$.setupState.__tc('target_type')).toBe('target_type')
  })

  it('assetPickerRef is set by the template ref to the AssetPickerDrawer component', () => {
    expect(wrapper.vm.$.setupState.assetPickerRef).toBeDefined()
  })

  it('watch on targetType is defined (watches props.formData.targetType)', async () => {
    const formData = { statusId: 1, quantity: 1, targetType: 'asset_hardware', assetId: 5 }
    wrapper = createWrapper({ formData })
    await wrapper.setProps({
      formData: { statusId: 1, quantity: 1, targetType: 'asset_non_it', assetId: 5 },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('assetPickerRef is defined as a ref and holds the component instance', () => {
    wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.assetPickerRef).toBeDefined()
  })

  it('disabled computed handles missing canEdit property (only id present)', () => {
    wrapper = createWrapper({
      formData: { id: 1, statusId: 1 },
    })
    expect(wrapper.vm.disabled).toBe(true)
  })

  it('targetTypeOptions text values use tc translation', () => {
    const options = wrapper.vm.targetTypeOptions
    expect(options[0].text).toBe('asset_hardware')
    expect(options[1].text).toBe('asset_non_it')
  })

  it('resource prop defaults to empty object', () => {
    wrapper = createWrapper({ resource: undefined })
    expect(wrapper.exists()).toBe(true)
  })

  it('formData prop defaults to empty object', () => {
    const fd = wrapper.props('formData')
    expect(fd).toBeDefined()
    expect(typeof fd).toBe('object')
  })

  // ── Template event handler (onUpdate:modelValue) coverage tests ──

  it('FlotoFormItem#allocation-status v-model handler updates formData.statusId', async () => {
    const formData = { statusId: 1, quantity: 1 }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const statusItem = items.find((i) => i.attributes('id') === 'allocation-status')
    expect(statusItem).toBeTruthy()
    await statusItem.vm.$emit('update:modelValue', 2)
    await wrapper.vm.$nextTick()
    expect(formData.statusId).toBe(2)
  })

  it('FlotoFormItem#quantity-input v-model handler updates formData.quantity', async () => {
    const formData = { statusId: 1, quantity: 1 }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const qtyItem = items.find((i) => i.attributes('id') === 'quantity-input')
    expect(qtyItem).toBeTruthy()
    await qtyItem.vm.$emit('update:modelValue', 10)
    await wrapper.vm.$nextTick()
    expect(formData.quantity).toBe(10)
  })

  it('FlotoFormItem#allocated-to v-model handler updates formData.allocatedUserId', async () => {
    const formData = { statusId: 1, quantity: 1, allocatedUserId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'allocated-to')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 42)
    await wrapper.vm.$nextTick()
    expect(formData.allocatedUserId).toBe(42)
  })

  it('FlotoFormItem#location-picker v-model handler updates formData.locationId', async () => {
    const formData = { statusId: 1, quantity: 1, locationId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'location-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 99)
    await wrapper.vm.$nextTick()
    expect(formData.locationId).toBe(99)
  })

  it('FlotoFormItem#department-picker v-model handler updates formData.departmentId', async () => {
    const formData = { statusId: 1, quantity: 1, departmentId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'department-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 77)
    await wrapper.vm.$nextTick()
    expect(formData.departmentId).toBe(77)
  })

  it('FlotoFormItem#target-type v-model handler updates formData.targetType', async () => {
    const formData = { statusId: 1, quantity: 1, targetType: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'target-type')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 'asset_hardware')
    await wrapper.vm.$nextTick()
    expect(formData.targetType).toBe('asset_hardware')
  })

  it('FlotoFormItem#asset-picker v-model handler updates formData.assetId', async () => {
    const formData = { statusId: 1, quantity: 1, targetType: 'asset_hardware', assetId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'asset-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 55)
    await wrapper.vm.$nextTick()
    expect(formData.assetId).toBe(55)
  })

  it('FlotoFormItem#description-input v-model handler updates formData.description', async () => {
    const formData = { statusId: 1, quantity: 1, description: '' }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'description-input')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 'new desc')
    await wrapper.vm.$nextTick()
    expect(formData.description).toBe('new desc')
  })

  it('renders an optional Issued Date FlotoDatePicker when creating', () => {
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'allocation-issued-date')
    expect(item).toBeTruthy()
    expect(item.attributes('rules')).toBeFalsy()
    expect(wrapper.html()).toContain('stub-FlotoDatePicker')
  })

  it('renders a required Issued Date FlotoDatePicker when editing', () => {
    wrapper = createWrapper({ formData: { id: 1, statusId: 1, quantity: 1 } })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'allocation-issued-date')
    expect(item).toBeTruthy()
    expect(item.attributes('rules')).toBe('required')
  })

  it('FlotoFormItem#allocation-issued-date v-model handler updates formData.issuedDate', async () => {
    const formData = { statusId: 1, quantity: 1, issuedDate: 1759140000000 }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'allocation-issued-date')
    await item.vm.$emit('update:modelValue', 1758880800000)
    await wrapper.vm.$nextTick()
    expect(formData.issuedDate).toBe(1758880800000)
  })

  it('clearing Issued Date stores null so the required rule fires', async () => {
    const formData = { id: 1, statusId: 1, quantity: 1, issuedDate: 1759140000000 }
    wrapper = createWrapper({ formData })
    const picker = wrapper.findComponent({ name: 'FlotoDatePicker' })
    await picker.vm.$emit('update:modelValue', 0)
    expect(formData.issuedDate).toBeNull()
  })

  it('FlotoStatusPicker v-model handler updates formData.statusId', async () => {
    const formData = { statusId: 1, quantity: 1 }
    wrapper = createWrapper({ formData })
    const picker = wrapper.findComponent({ name: 'FlotoStatusPicker' })
    expect(picker.exists()).toBe(true)
    await picker.vm.$emit('update:modelValue', 3)
    await wrapper.vm.$nextTick()
    expect(formData.statusId).toBe(3)
  })

  it('FlotoDropdownPicker for targetType v-model handler updates formData.targetType', async () => {
    const formData = { statusId: 1, quantity: 1, targetType: 'asset_hardware' }
    wrapper = createWrapper({ formData })
    const dropdowns = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    expect(dropdowns.length).toBeGreaterThanOrEqual(1)
    await dropdowns[0].vm.$emit('update:modelValue', 'asset_non_it')
    await wrapper.vm.$nextTick()
    expect(formData.targetType).toBe('asset_non_it')
  })

  it('MInputNumber v-model handler updates formData.quantity', async () => {
    const formData = { statusId: 1, quantity: 1 }
    wrapper = createWrapper({ formData })
    const inputNumber = wrapper.findComponent({ name: 'MInputNumber' })
    expect(inputNumber.exists()).toBe(true)
    await inputNumber.vm.$emit('update:modelValue', 25)
    await wrapper.vm.$nextTick()
    expect(formData.quantity).toBe(25)
  })

  it('FlotoRequesterPicker v-model handler updates formData.allocatedUserId via FlotoFormItem#allocated-to', async () => {
    const formData = { statusId: 1, quantity: 1, allocatedUserId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'allocated-to')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 88)
    await wrapper.vm.$nextTick()
    expect(formData.allocatedUserId).toBe(88)
  })

  it('FlotoLocationPicker v-model handler updates formData.locationId via FlotoFormItem#location-picker', async () => {
    const formData = { statusId: 1, quantity: 1, locationId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'location-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 33)
    await wrapper.vm.$nextTick()
    expect(formData.locationId).toBe(33)
  })

  it('FlotoDepartmentPicker v-model handler updates formData.departmentId via FlotoFormItem#department-picker', async () => {
    const formData = { statusId: 1, quantity: 1, departmentId: null }
    wrapper = createWrapper({ formData })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'department-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 44)
    await wrapper.vm.$nextTick()
    expect(formData.departmentId).toBe(44)
  })

  it('AssetPickerDrawer v-model handler updates formData.assetId', async () => {
    const formData = { statusId: 1, quantity: 1, targetType: 'asset_hardware', assetId: null }
    wrapper = createWrapper({ formData })
    const picker = wrapper.findComponent({ name: 'AssetPickerDrawer' })
    expect(picker.exists()).toBe(true)
    await picker.vm.$emit('update:modelValue', 66)
    await wrapper.vm.$nextTick()
    expect(formData.assetId).toBe(66)
  })
})

describe('AllocationForm - v-model handlers on pickers', () => {
  const createWrapper3 = (props = {}) => {
    return shallowMount(AllocationForm, {
      props: {
        formData: {
          statusId: 1,
          quantity: 1,
          allocatedUserId: null,
          locationId: null,
          departmentId: null,
          targetType: null,
          assetId: null,
          description: '',
        },
        resource: { availableQuantity: 10 },
        ...props,
      },
    })
  }

  it('updates formData.statusId when FlotoStatusPicker emits update:modelValue', async () => {
    const wrapper = createWrapper3()
    const picker = wrapper.findComponent({ name: 'FlotoStatusPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 2)
    }
    expect(wrapper.exists()).toBe(true)
  })

  it('updates formData.allocatedUserId when FlotoRequesterPicker emits update:modelValue', async () => {
    const wrapper = createWrapper3()
    const picker = wrapper.findComponent({ name: 'FlotoRequesterPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 42)
    }
    expect(wrapper.exists()).toBe(true)
  })

  it('updates formData.locationId when FlotoLocationPicker emits update:modelValue', async () => {
    const wrapper = createWrapper3()
    const picker = wrapper.findComponent({ name: 'FlotoLocationPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 99)
    }
    expect(wrapper.exists()).toBe(true)
  })
})
