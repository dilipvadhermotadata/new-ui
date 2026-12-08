import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ConfirmSwitch from '@components/comfirm-switch.vue'

const MSwitchStub = {
  name: 'MSwitch',
  props: ['checked', 'disabled'],
  emits: ['update:checked'],
  template: '<div class="stub-MSwitch" />',
}

const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'noIconShadow'],
  emits: ['hide', 'confirm'],
  template:
    '<div class="stub-FlotoConfirmModal"><slot name="trigger" v-bind="{ open: () => {} }" /><slot name="icon" /><slot name="title" /><slot name="message" /><slot /></div>',
}

describe('ConfirmSwitch', () => {
  const wrap = (props = {}) =>
    mount(ConfirmSwitch, {
      props: { modelValue: false, ...props },
      global: { stubs: { FlotoConfirmModal: FlotoConfirmModalStub, MSwitch: MSwitchStub } },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders FlotoConfirmModal and MSwitch', () => {
    const w = wrap()
    expect(w.find('.stub-FlotoConfirmModal').exists()).toBe(true)
    expect(w.find('.stub-MSwitch').exists()).toBe(true)
  })

  it('emits immediately when confirm is false', () => {
    const w = wrap({ confirm: false })
    w.vm.$.setupState.confirmChangeSwitch(true)
    expect(w.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('shows confirm modal when confirm is true', () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.confirmChangeSwitch(true)
    expect(w.vm.$.setupState.showConfirmModal).toBe(true)
  })

  it('emits on handleConfirm', () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.confirmChangeSwitch(true)
    w.vm.$.setupState.handleConfirm()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([true])
    expect(w.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('reverts on handleCancel', () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.confirmChangeSwitch(true)
    w.vm.$.setupState.handleCancel()
    expect(w.emitted('update:modelValue')).toBeFalsy()
    expect(w.vm.$.setupState.currentValue).toBe(false)
    expect(w.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('displays custom message', () => {
    expect(wrap({ message: 'Custom msg' }).text()).toContain('Custom msg')
  })

  it('displays messageOn when toggling on', async () => {
    const w = wrap({ confirm: true, messageOn: 'Enabling...' })
    w.vm.$.setupState.confirmChangeSwitch(true)
    await w.vm.$nextTick()
    expect(w.text()).toContain('Enabling...')
  })

  it('displays messageOff when toggling off', async () => {
    const w = wrap({ modelValue: true, confirm: true, messageOff: 'Disabling...' })
    w.vm.$.setupState.confirmChangeSwitch(false)
    await w.vm.$nextTick()
    expect(w.text()).toContain('Disabling...')
  })

  it('uses confirmCheckerFn', () => {
    const fn = vi.fn(() => true)
    const w = wrap({ confirmCheckerFn: fn })
    w.vm.$.setupState.confirmChangeSwitch(true)
    expect(fn).toHaveBeenCalledWith(true)
    expect(w.vm.$.setupState.showConfirmModal).toBe(true)
  })

  it('syncs currentValue on modelValue change', async () => {
    const w = wrap()
    await w.setProps({ modelValue: true })
    expect(w.vm.$.setupState.currentValue).toBe(true)
  })

  it('falls back to default message', async () => {
    const w = wrap({ confirm: true })
    w.vm.$.setupState.confirmChangeSwitch(true)
    await w.vm.$nextTick()
    expect(w.text()).toContain('confirm_reset_form')
  })
})
