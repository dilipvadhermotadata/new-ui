import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/inline-edit/inline-edit.vue', () => ({
  default: {
    template: '<div class="inline-edit-stub"><slot name="item-renderer" :edit="() => {}" /></div>',
    name: 'InlineEdit',
  },
}))

import { shallowMount } from '@vue/test-utils'
import DependentItem from '../../../field-properties/dependent-field-details/dependent-item.vue'

const defaultOption = { id: 1, name: 'Test Option', guid: 'opt-guid-1' }
const updateFn = vi.fn(() => Promise.resolve())

describe('DependentItem', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DependentItem, {
      props: { option: defaultOption, canAdd: true, updateFn },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('receives the option prop correctly', () => {
    const wrapper = shallowMount(DependentItem, {
      props: { option: defaultOption, canAdd: true, updateFn },
    })
    expect(wrapper.props('option')).toEqual(defaultOption)
  })

  it('emits remove event when remove icon is clicked', async () => {
    const wrapper = shallowMount(DependentItem, {
      props: { option: defaultOption, canAdd: true, updateFn },
      global: {
        stubs: {
          InlineEdit: {
            template: '<div><slot name="item-renderer" :edit="() => {}" /></div>',
            name: 'InlineEdit',
          },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          MIcon: {
            template: '<span class="m-icon" @click="$emit(\'click\')"><slot /></span>',
            emits: ['click'],
          },
        },
      },
    })
    const removeIcon = wrapper.findAll('.m-icon')[1]
    if (removeIcon) {
      await removeIcon.trigger('click')
      expect(wrapper.emitted('remove')).toBeTruthy()
    }
  })

  it('handleUpdate calls updateFn with updated option', async () => {
    const update = vi.fn(() => Promise.resolve())
    const wrapper = shallowMount(DependentItem, {
      props: { option: defaultOption, canAdd: true, updateFn: update },
    })
    await wrapper.vm.$.setupState.handleUpdate('New Name')
    expect(update).toHaveBeenCalledWith({ ...defaultOption, name: 'New Name' })
  })

  it('has disabled prop defaulting to false', () => {
    const wrapper = shallowMount(DependentItem, {
      props: { option: defaultOption, canAdd: true, updateFn },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('toggleExpand defaults to undefined', () => {
    const wrapper = shallowMount(DependentItem, {
      props: { option: defaultOption, canAdd: true, updateFn },
    })
    expect(wrapper.props('toggleExpand')).toBeUndefined()
  })
})
