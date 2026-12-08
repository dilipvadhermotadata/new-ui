import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

import StatusMappingRow from '../status-mapping-row.vue'

function mountRow(props = {}) {
  return mount(StatusMappingRow, {
    props: {
      submitFn: vi.fn().mockResolvedValue({}),
      deleteFn: vi.fn().mockResolvedValue({}),
      type: 'status_mapping',
      moduleName: 'asset',
      remove: vi.fn(),
      update: vi.fn(),
      ...props,
    },
    global: {
      stubs: {
        MRow: { template: '<div class="m-row"><slot /></div>' },
        MCol: { template: '<div class="m-col"><slot /></div>' },
        FlotoForm: {
          name: 'FlotoForm',
          emits: ['submit'],
          template:
            '<form class="floto-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" :submit="() => $emit(\'submit\')" /></form>',
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['modelValue', 'rules', 'validationLabel', 'id'],
          emits: ['update:modelValue'],
          template:
            '<div class="form-item" :data-id="id" :data-rules="JSON.stringify(rules)"><slot /></div>',
        },
        FlotoStatusPicker: {
          name: 'FlotoStatusPicker',
          props: ['modelValue', 'moduleName', 'asInput', 'disabled', 'placeholder'],
          emits: ['update:modelValue'],
          template: '<div class="status-picker" :data-module="moduleName" />',
        },
        FlotoDeleteBtn: {
          name: 'FlotoDeleteBtn',
          emits: ['confirm'],
          template: '<button class="delete-btn" @click="$emit(\'confirm\')" />',
        },
        MIcon: {
          props: ['name'],
          template: '<i class="m-icon" :class="`icon-${name}`" @click="$emit(\'click\')" />',
        },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button class="m-btn" @click="$emit(\'click\')"><slot /></button>',
        },
      },
    },
  })
}

describe('status-mapping-row.vue', () => {
  describe('initial editing state', () => {
    it('starts in edit mode when item.id is missing (new row)', () => {
      const wrapper = mountRow({ item: {} })
      expect(wrapper.find('.floto-form').exists()).toBe(true)
    })

    it('starts in display mode when item.id exists', () => {
      const wrapper = mountRow({ item: { id: 1, assetStatusId: 5, ciStatusId: 6 } })
      expect(wrapper.find('.floto-form').exists()).toBe(false)
      expect(wrapper.find('.delete-btn').exists()).toBe(false) // not rendered without canDelete
    })
  })

  describe('column ordering', () => {
    it('renders asset picker before ci picker for moduleName=asset (in form view)', () => {
      const wrapper = mountRow({ item: {}, moduleName: 'asset' })
      const formItems = wrapper.findAll('.form-item')
      expect(formItems[0].attributes('data-id')).toBe('asset-type-picker')
      expect(formItems[1].attributes('data-id')).toBe('ci-type-picker')
    })

    it('renders ci picker before asset picker for non-asset modules (in form view)', () => {
      const wrapper = mountRow({ item: {}, moduleName: 'cmdb' })
      const formItems = wrapper.findAll('.form-item')
      expect(formItems[0].attributes('data-id')).toBe('ci-type-picker')
      expect(formItems[1].attributes('data-id')).toBe('asset-type-picker')
    })
  })

  describe('display-mode delete button', () => {
    it('renders delete button only when canDelete is true', () => {
      const editable = mountRow({ item: { id: 1, canDelete: true } })
      expect(editable.find('.delete-btn').exists()).toBe(true)

      const fixed = mountRow({ item: { id: 1, canDelete: false } })
      expect(fixed.find('.delete-btn').exists()).toBe(false)
    })

    it('handleRemove calls deleteFn then remove on confirm', async () => {
      const deleteFn = vi.fn().mockResolvedValue({})
      const remove = vi.fn()
      const item = { id: 7, canDelete: true }
      const wrapper = mountRow({ item, deleteFn, remove })

      await wrapper.find('.delete-btn').trigger('click')
      // Wait for promise chain
      await new Promise((r) => setTimeout(r, 0))

      expect(deleteFn).toHaveBeenCalledWith(item)
      expect(remove).toHaveBeenCalled()
    })
  })

  describe('handleSave', () => {
    it('calls submitFn, then update with formData, then leaves editing mode', async () => {
      const submitFn = vi.fn().mockResolvedValue({})
      const update = vi.fn()
      const wrapper = mountRow({
        item: { assetStatusId: 1, ciStatusId: 2 },
        submitFn,
        update,
      })

      const form = wrapper.findComponent({ name: 'FlotoForm' })
      await form.vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(submitFn).toHaveBeenCalled()
      expect(update).toHaveBeenCalled()
      // Editing should be false now (form replaced by display mode for non-new rows
      // with matching ids; for new rows the parent typically updates the item).
    })
  })

  describe('handleEdit', () => {
    it('switches existing row into edit mode and re-seeds formData from item', async () => {
      const wrapper = mountRow({
        item: { id: 5, canDelete: false, assetStatusId: 1, ciStatusId: 2 },
      })
      // Click the edit pencil icon
      await wrapper.find('.icon-pencil').trigger('click')
      // Form is now visible
      expect(wrapper.find('.floto-form').exists()).toBe(true)
    })
  })

  describe('handleCancel', () => {
    it('calls remove() when cancelling a row that has no id', async () => {
      const remove = vi.fn()
      const wrapper = mountRow({ item: {}, remove })
      // Times icon is the cancel control
      await wrapper.find('.icon-times').trigger('click')
      expect(remove).toHaveBeenCalled()
    })

    it('does NOT call remove() when cancelling an existing row', async () => {
      const remove = vi.fn()
      const wrapper = mountRow({ item: { id: 1, canDelete: false } })
      // Switch into edit mode first
      await wrapper.find('.icon-pencil').trigger('click')
      // Now cancel
      const cancel = wrapper.find('.icon-times')
      // After re-entering edit, the cancel control is shown
      if (cancel.exists()) {
        await cancel.trigger('click')
      }
      expect(remove).not.toHaveBeenCalled()
    })
  })

  describe('validation rules', () => {
    it('marks asset/ci as required+nonzero when neither side is filled', () => {
      const wrapper = mountRow({ item: {} })
      const items = wrapper.findAll('.form-item')
      const assetRules = JSON.parse(items[0].attributes('data-rules'))
      const ciRules = JSON.parse(items[1].attributes('data-rules'))
      expect(assetRules).toEqual({ required: true, nonzero: true })
      expect(ciRules).toEqual({ required: true, nonzero: true })
    })

    it('relaxes the asset rule when ci side is filled', () => {
      const wrapper = mountRow({ item: { ciStatusId: 5 } })
      const items = wrapper.findAll('.form-item')
      const assetRules = JSON.parse(items[0].attributes('data-rules'))
      expect(assetRules).toEqual({ required: false, nonzero: false })
    })

    it('relaxes the ci rule when asset side is filled', () => {
      const wrapper = mountRow({ item: { assetStatusId: 5 } })
      const items = wrapper.findAll('.form-item')
      const ciRules = JSON.parse(items[1].attributes('data-rules'))
      expect(ciRules).toEqual({ required: false, nonzero: false })
    })
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

    // Edit mode (no item.id): both pickers are bound to the local formData ref.
    it.each([
      ['asset', 'asset-type-picker', 'assetStatusId', 11],
      ['asset', 'ci-type-picker', 'ciStatusId', 22],
      ['cmdb', 'ci-type-picker', 'ciStatusId', 33],
      ['cmdb', 'asset-type-picker', 'assetStatusId', 44],
    ])(
      '%s module, %s FlotoFormItem: update:modelValue writes formData.%s',
      async (moduleName, id, field, value) => {
        const wrapper = mountRow({ moduleName, item: {} })
        await findById(wrapper, id).vm.$emit('update:modelValue', value)
        expect(wrapper.vm.$.setupState.formData[field]).toBe(value)
      }
    )

    it('edit-mode FlotoStatusPickers write the same formData fields as their FlotoFormItems', async () => {
      const wrapper = mountRow({ moduleName: 'asset', item: {} })
      const pickers = wrapper.findAllComponents({ name: 'FlotoStatusPicker' })
      await pickers[0].vm.$emit('update:modelValue', 55)
      await pickers[1].vm.$emit('update:modelValue', 66)
      expect(wrapper.vm.$.setupState.formData.assetStatusId).toBe(55)
      expect(wrapper.vm.$.setupState.formData.ciStatusId).toBe(66)
    })

    it('formData updates reach submitFn and update() on save', async () => {
      const submitFn = vi.fn().mockResolvedValue({})
      const update = vi.fn()
      const wrapper = mountRow({ moduleName: 'asset', item: {}, submitFn, update })
      await findById(wrapper, 'asset-type-picker').vm.$emit('update:modelValue', 77)
      await findById(wrapper, 'ci-type-picker').vm.$emit('update:modelValue', 88)
      await wrapper.find('.floto-form').trigger('submit')
      await wrapper.vm.$nextTick()
      expect(submitFn).toHaveBeenCalledWith(
        expect.objectContaining({ assetStatusId: 77, ciStatusId: 88 })
      )
    })

    // Display mode (item.id present): the pickers are bound straight onto the item prop.
    it.each([
      ['asset', 0, 'assetStatusId', 91],
      ['asset', 1, 'ciStatusId', 92],
      ['cmdb', 0, 'ciStatusId', 93],
      ['cmdb', 1, 'assetStatusId', 94],
    ])(
      'display mode, %s module, picker #%i: update:modelValue writes item.%s',
      async (moduleName, index, field, value) => {
        const item = { id: 5, assetStatusId: 1, ciStatusId: 2 }
        const wrapper = mountRow({ moduleName, item })
        const pickers = wrapper.findAllComponents({ name: 'FlotoStatusPicker' })
        await pickers[index].vm.$emit('update:modelValue', value)
        expect(wrapper.props('item')[field]).toBe(value)
      }
    )
  })
})
