import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k),
    tc: (k) => k,
  }),
}))

import UsedByPicker from '../../components/used-by-picker.vue'

const RequesterPickerStub = {
  name: 'FlotoRequesterPicker',
  props: ['modelValue', 'multiple'],
  emits: ['update:model-value'],
  template: '<div class="stub-FlotoRequesterPicker" />',
}

const ConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['modelValue'],
  emits: ['update:modelValue', 'confirm', 'cancel', 'hide'],
  template: `<div v-if="modelValue" class="stub-FlotoConfirmModal">
    <slot name="icon" /><span class="confirm-message"><slot name="message" /></span>
  </div>`,
}

describe('UsedByPicker', () => {
  // VTU's emitted() does not track this multi-root component, so assert via the listener.
  const onUpdate = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}, attrs = {}) =>
    mount(UsedByPicker, {
      props: { modelValue: [1, 2], confirm: true, 'onUpdate:modelValue': onUpdate, ...props },
      attrs,
      global: {
        components: {
          FlotoRequesterPicker: RequesterPickerStub,
          FlotoConfirmModal: ConfirmModalStub,
        },
        stubs: { FlotoRequesterPicker: false, FlotoConfirmModal: false },
      },
    })

  const picker = (wrapper) => wrapper.findComponent({ name: 'FlotoRequesterPicker' })
  const modal = (wrapper) => wrapper.findComponent({ name: 'FlotoConfirmModal' })

  it('passes modelValue, multiple and fallthrough attrs to the requester picker', () => {
    const wrapper = wrap({}, { disabled: true, class: 'material-input-no-border' })
    expect(picker(wrapper).props('modelValue')).toEqual([1, 2])
    expect(picker(wrapper).props('multiple')).not.toBe(false)
    expect(picker(wrapper).attributes('disabled')).toBeDefined()
    expect(picker(wrapper).classes()).toContain('material-input-no-border')
  })

  it('emits immediately and renders no confirm modal when confirm is false', async () => {
    const wrapper = wrap({ confirm: false })
    expect(modal(wrapper).exists()).toBe(false)
    await picker(wrapper).vm.$emit('update:model-value', [1, 2, 3])
    expect(onUpdate.mock.calls).toEqual([[[1, 2, 3]]])
  })

  it('mounts no confirm modal until the first change needing confirmation', async () => {
    const wrapper = wrap()
    expect(modal(wrapper).exists()).toBe(false)
    // An unchanged selection passes through, so still nothing to mount.
    await picker(wrapper).vm.$emit('update:model-value', [2, 1])
    expect(modal(wrapper).exists()).toBe(false)
    await picker(wrapper).vm.$emit('update:model-value', [1, 2, 3])
    expect(modal(wrapper).exists()).toBe(true)
  })

  it('keeps the modal mounted after the user cancels', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [1])
    await modal(wrapper).vm.$emit('update:modelValue', false)
    expect(modal(wrapper).exists()).toBe(true)
  })

  it('opens the confirm modal and does not emit on change when confirm is true', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [1, 2, 3])
    expect(onUpdate).not.toHaveBeenCalled()
    expect(modal(wrapper).props('modelValue')).toBe(true)
  })

  it('emits the pending value once the user confirms', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [1, 2, 3])
    await modal(wrapper).vm.$emit('confirm')
    expect(onUpdate.mock.calls).toEqual([[[1, 2, 3]]])
  })

  it('emits nothing and keeps the old selection when the user cancels', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [1])
    await modal(wrapper).vm.$emit('cancel')
    await modal(wrapper).vm.$emit('update:modelValue', false)
    expect(onUpdate).not.toHaveBeenCalled()
    expect(modal(wrapper).props('modelValue')).toBe(false)
    expect(picker(wrapper).props('modelValue')).toEqual([1, 2])
  })

  it('shows the update message when a user is added or replaced', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [1, 3])
    expect(wrapper.find('.confirm-message').text()).toBe('confirm_update:{"resource":"used_by"}')
  })

  it('shows the update message when assigning from an empty value', async () => {
    const wrapper = wrap({ modelValue: [] })
    await picker(wrapper).vm.$emit('update:model-value', [5])
    expect(wrapper.find('.confirm-message').text()).toBe('confirm_update:{"resource":"used_by"}')
  })

  it('shows the remove message when a user is removed', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [2])
    expect(wrapper.find('.confirm-message').text()).toBe('confirm_remove_item:{"item":"used_by"}')
  })

  it('treats the picker clearing to 0 as a removal and confirms with 0', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', 0)
    expect(wrapper.find('.confirm-message').text()).toBe('confirm_remove_item:{"item":"used_by"}')
    await modal(wrapper).vm.$emit('confirm')
    expect(onUpdate.mock.calls).toEqual([[0]])
  })

  it('emits without confirmation when the selection is unchanged', async () => {
    const wrapper = wrap()
    await picker(wrapper).vm.$emit('update:model-value', [2, 1])
    expect(modal(wrapper).exists()).toBe(false)
    expect(onUpdate.mock.calls).toEqual([[[2, 1]]])
  })
})
