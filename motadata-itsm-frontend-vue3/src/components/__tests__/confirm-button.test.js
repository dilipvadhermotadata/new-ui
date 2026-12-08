import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ConfirmButton from '@components/confirm-button.vue'

const MRadioGroupStub = {
  name: 'MRadioGroup',
  props: ['modelValue', 'asButton', 'options', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div class="stub-MRadioGroup" />',
}

const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'noIconShadow'],
  emits: ['hide', 'confirm'],
  template:
    '<div class="stub-FlotoConfirmModal"><slot name="trigger" v-bind="{ open: () => {} }" /><slot name="icon" /><slot name="title" /><slot name="message" /><slot /></div>',
}

describe('ConfirmButton', () => {
  const options = [
    { text: 'Yes', value: true },
    { text: 'No', value: false },
  ]

  const wrap = (props = {}) =>
    mount(ConfirmButton, {
      props: { modelValue: false, options, ...props },
      global: { stubs: { FlotoConfirmModal: FlotoConfirmModalStub, MRadioGroup: MRadioGroupStub } },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders FlotoConfirmModal and MRadioGroup', () => {
    const w = wrap()
    expect(w.find('.stub-FlotoConfirmModal').exists()).toBe(true)
    expect(w.find('.stub-MRadioGroup').exists()).toBe(true)
  })

  it('passes options to MRadioGroup', () => {
    expect(wrap().findComponent({ name: 'MRadioGroup' }).props('options')).toEqual(options)
  })

  it('passes disabled prop', () => {
    expect(wrap({ disabled: true }).findComponent({ name: 'MRadioGroup' }).props('disabled')).toBe(
      true
    )
  })

  it('emits immediately when confirm is false', () => {
    const w = wrap({ confirm: false })
    w.vm.$.setupState.currentValue = true
    expect(w.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('stores pending value and shows modal when confirm is true', () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.currentValue = true
    expect(w.vm.$.setupState.showConfirmModal).toBe(true)
    expect(w.vm.$.setupState.pendingValue).toBe(true)
  })

  it('emits on handleConfirm', () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.currentValue = true
    w.vm.$.setupState.handleConfirm()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([true])
    expect(w.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('clears pending on handleCancel', () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.currentValue = true
    w.vm.$.setupState.handleCancel()
    expect(w.emitted('update:modelValue')).toBeFalsy()
    expect(w.vm.$.setupState.showConfirmModal).toBe(false)
    expect(w.vm.$.setupState.pendingValue).toBeNull()
  })

  it('displays message prop', () => {
    expect(wrap({ message: 'Are you sure?' }).text()).toContain('Are you sure?')
  })
})
