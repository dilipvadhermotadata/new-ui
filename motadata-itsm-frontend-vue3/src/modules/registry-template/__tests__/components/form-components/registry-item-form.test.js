/**
 * Test type: Component
 * Covers: registry-item-form.vue — canShow* computed branches on itemAction,
 * watcher resetting valueName/valueData when itemAction changes to add_key/delete_key,
 * and dynamic-variable change handler.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'

vi.mock('../../../components/form-components/dynamic-veriable-drawer.vue', () => ({
  default: {
    name: 'DynamicVariableDrawer',
    props: ['disabled'],
    emits: ['change'],
    template: '<div class="stub-dyn-drawer" />',
  },
}))

import RegistryItemForm from '../../../components/form-components/registry-item-form.vue'

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'rules', 'label', 'placeholder', 'disabled'],
  template: `<div class="stub-form-item" :data-id="$attrs.id"><slot /><slot name="addonAfter" /></div>`,
  inheritAttrs: false,
}

const mountForm = ({ formData, resetForm = vi.fn(), disabled = false } = {}) =>
  mount(RegistryItemForm, {
    props: {
      formData: reactive({ ...formData }),
      resetForm,
      disabled,
    },
    global: {
      stubs: { FlotoFormItem: formItemStub },
    },
  })

describe('RegistryItemForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('field visibility', () => {
    it('shows operation, header_key, sub_key, data_type, value_name, value_data, description for write_value', () => {
      const wrapper = mountForm({ formData: { itemAction: 'write_value' } })
      const ids = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((f) => f.attributes('data-id') || f.vm.$attrs.id)
      expect(ids).toEqual(
        expect.arrayContaining([
          'operation-picker',
          'header-key-picker',
          'sub-key-input',
          'data-type-picker',
          'value-name',
          'value-data',
          'description-input',
        ])
      )
    })

    it('hides data_type, value_name, value_data when itemAction is add_key', () => {
      const wrapper = mountForm({ formData: { itemAction: 'add_key' } })
      expect(wrapper.find('[data-id="data-type-picker"]').exists()).toBe(false)
      expect(wrapper.find('[data-id="value-name"]').exists()).toBe(false)
      expect(wrapper.find('[data-id="value-data"]').exists()).toBe(false)
    })

    it('hides data_type, value_name, value_data when itemAction is delete_key', () => {
      const wrapper = mountForm({ formData: { itemAction: 'delete_key' } })
      expect(wrapper.find('[data-id="data-type-picker"]').exists()).toBe(false)
      expect(wrapper.find('[data-id="value-name"]').exists()).toBe(false)
      expect(wrapper.find('[data-id="value-data"]').exists()).toBe(false)
    })

    it('hides value_data specifically when itemAction is delete_value (but still shows value_name + data_type)', () => {
      const wrapper = mountForm({ formData: { itemAction: 'delete_value' } })
      expect(wrapper.find('[data-id="value-name"]').exists()).toBe(true)
      expect(wrapper.find('[data-id="data-type-picker"]').exists()).toBe(true)
      expect(wrapper.find('[data-id="value-data"]').exists()).toBe(false)
    })
  })

  describe('itemAction watcher', () => {
    it('resets valueName/valueData when itemAction changes to add_key', async () => {
      const resetForm = vi.fn()
      const formData = reactive({
        itemAction: 'write_value',
        valueName: 'foo',
        valueData: 'bar',
      })
      mount(RegistryItemForm, {
        props: { formData, resetForm },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })

      formData.itemAction = 'add_key'
      await new Promise((r) => setTimeout(r, 0))

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({ valueName: null, valueData: null })
      )
    })

    it('resets valueName/valueData when itemAction changes to delete_key', async () => {
      const resetForm = vi.fn()
      const formData = reactive({
        itemAction: 'write_value',
        valueName: 'foo',
        valueData: 'bar',
      })
      mount(RegistryItemForm, {
        props: { formData, resetForm },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })

      formData.itemAction = 'delete_key'
      await new Promise((r) => setTimeout(r, 0))

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({ valueName: null, valueData: null })
      )
    })

    it('does NOT reset when itemAction changes to a value-bearing action', async () => {
      const resetForm = vi.fn()
      const formData = reactive({
        itemAction: 'write_value',
        valueName: 'foo',
        valueData: 'bar',
      })
      mount(RegistryItemForm, {
        props: { formData, resetForm },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })

      formData.itemAction = 'delete_value'
      await new Promise((r) => setTimeout(r, 0))

      expect(resetForm).not.toHaveBeenCalled()
    })

    it('immediate watcher fires on mount and resets when initial action is add_key', () => {
      const resetForm = vi.fn()
      mount(RegistryItemForm, {
        props: {
          formData: { itemAction: 'add_key', valueName: 'x', valueData: 'y' },
          resetForm,
        },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })
      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({ valueName: null, valueData: null })
      )
    })
  })

  describe('handleDynamicVariableChange', () => {
    it('passes the change to resetForm spread over current formData', async () => {
      const resetForm = vi.fn()
      const formData = { itemAction: 'write_value', valueName: 'old' }
      const wrapper = mount(RegistryItemForm, {
        props: { formData, resetForm },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })

      const drawer = wrapper.findAllComponents({ name: 'DynamicVariableDrawer' })[0]
      await drawer.vm.$emit('change', '$VAR')

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          itemAction: 'write_value',
          valueName: '$VAR',
        })
      )
    })

    it('valueData drawer change targets valueData (not valueName)', async () => {
      const resetForm = vi.fn()
      const formData = { itemAction: 'write_value', valueData: 'old' }
      const wrapper = mount(RegistryItemForm, {
        props: { formData, resetForm },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })
      const drawers = wrapper.findAllComponents({ name: 'DynamicVariableDrawer' })
      // The valueData drawer is rendered inside the value-data FlotoFormItem
      const valueDataDrawer = drawers[drawers.length - 1]
      await valueDataDrawer.vm.$emit('change', '$VARDATA')

      expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ valueData: '$VARDATA' }))
    })
  })

  it('forwards disabled to nested FlotoDropdownPicker stubs', () => {
    const wrapper = mountForm({
      formData: { itemAction: 'write_value' },
      disabled: true,
    })
    const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    pickers.forEach((p) => {
      expect(p.props('disabled') || p.attributes('disabled') !== undefined).toBe(true)
    })
  })
  describe('v-model bindings', () => {
    const baseFormData = {
      itemAction: 'add_value',
      headerKey: 'HKEY_LOCAL_MACHINE',
      subKey: 'SOFTWARE\\Acme',
      dataType: 'string',
      valueName: 'Flag',
      valueData: '1',
      description: '',
    }

    const findById = (wrapper, id) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('data-id') === id)

    it.each([
      ['operation-picker', 'itemAction', 'delete_value'],
      ['header-key-picker', 'headerKey', 'HKEY_CURRENT_USER'],
      ['sub-key-input', 'subKey', 'SOFTWARE\\Other'],
      ['data-type-picker', 'dataType', 'dword'],
      ['value-name', 'valueName', 'NewFlag'],
      ['description-input', 'description', 'Sets the flag'],
    ])('%s FlotoFormItem: update:modelValue writes formData.%s', async (id, field, value) => {
      const wrapper = mountForm({ formData: baseFormData })
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(wrapper.props('formData')[field]).toBe(value)
    })

    it('value-data FlotoFormItem: update:modelValue writes formData.valueData', async () => {
      const wrapper = mountForm({ formData: baseFormData })
      await findById(wrapper, 'value-data').vm.$emit('update:modelValue', '0')
      expect(wrapper.props('formData').valueData).toBe('0')
    })

    it.each([
      [0, 'itemAction', 'delete_key'],
      [1, 'headerKey', 'HKEY_USERS'],
      [2, 'dataType', 'binary'],
    ])(
      'FlotoDropdownPicker #%i: update:modelValue writes the same formData.%s field as its FlotoFormItem',
      async (index, field, value) => {
        const wrapper = mountForm({ formData: baseFormData })
        const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
        expect(pickers.length).toBe(3)
        await pickers[index].vm.$emit('update:modelValue', value)
        expect(wrapper.props('formData')[field]).toBe(value)
      }
    )
  })
})
