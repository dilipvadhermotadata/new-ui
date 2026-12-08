import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['field', 'modelValue', 'inputSize', 'disabled', 'canDelete', 'rules'],
    template:
      '<div class="inline-edit-stub"><slot name="item-renderer" :item="modelValue" :edit="() => {}" /></div>',
    emits: ['update:modelValue', 'change', 'remove'],
  },
}))

vi.mock('../inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['field', 'modelValue', 'inputSize', 'disabled', 'canDelete', 'rules'],
    template:
      '<div class="inline-edit-stub"><slot name="item-renderer" :item="modelValue" :edit="() => {}" /></div>',
    emits: ['update:modelValue', 'change', 'remove'],
  },
}))

import IPAddress from '@components/data-picker/ip-address.vue'
import MacAddress from '@components/data-picker/mac-address.vue'
import Subdomain from '@components/data-picker/subdomain.vue'
import Version from '@components/data-picker/version.vue'

describe('IPAddress', () => {
  const wrap = (props = {}) => mount(IPAddress, { props: { modelValue: '192.168.1.1', ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays modelValue', () => {
    expect(wrap({ modelValue: '10.0.0.1' }).text()).toContain('10.0.0.1')
  })

  it('displays --- when empty', () => {
    expect(wrap({ modelValue: '' }).text()).toContain('---')
  })

  it('hides edit icon when disabled', () => {
    expect(wrap({ disabled: true }).find('.action').exists()).toBe(false)
  })

  it('defaults field to ip_address', () => {
    expect(wrap().vm.$.setupState.fieldLabel).toBe('ip_address')
  })

  it('always includes ip validation rule', () => {
    const rules = wrap().vm.$.setupState.ipValidationRules
    expect(rules.ip).toBe(true)
  })
})

describe('MacAddress', () => {
  const wrap = (props = {}) =>
    mount(MacAddress, { props: { modelValue: 'AA:BB:CC:DD:EE:FF', ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays modelValue', () => {
    expect(wrap().text()).toContain('AA:BB:CC:DD:EE:FF')
  })

  it('defaults field to mac_address', () => {
    expect(wrap().vm.$.setupState.fieldLabel).toBe('mac_address')
  })

  it('includes mac_address validation rule', () => {
    expect(wrap().vm.$.setupState.macValidationRules.mac_address).toBe(true)
  })
})

describe('Subdomain', () => {
  const wrap = (props = {}) => mount(Subdomain, { props: { modelValue: 'app.example', ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays modelValue', () => {
    expect(wrap().text()).toContain('app.example')
  })

  it('defaults field to subdomain', () => {
    expect(wrap().vm.$.setupState.field).toBe('subdomain')
  })

  it('showEditIcon starts false', () => {
    expect(wrap().vm.$.setupState.showEditIcon).toBe(false)
  })

  it('handleMouseEnter shows edit icon', () => {
    const w = wrap()
    w.vm.$.setupState.handleMouseEnter()
    expect(w.vm.$.setupState.showEditIcon).toBe(true)
  })

  it('handleMouseExit hides edit icon', () => {
    const w = wrap()
    w.vm.$.setupState.handleMouseEnter()
    w.vm.$.setupState.handleMouseExit()
    expect(w.vm.$.setupState.showEditIcon).toBe(false)
  })

  it('handleMouseExit does nothing when disabled', () => {
    const w = wrap({ disabled: true })
    w.vm.$.setupState.showEditIcon = true
    w.vm.$.setupState.handleMouseExit()
    expect(w.vm.$.setupState.showEditIcon).toBe(true)
  })

  it('emits both update:modelValue and change when InlineEdit updates', async () => {
    const w = wrap()
    const inlineEdit = w.findComponent({ name: 'InlineEdit' })
    await inlineEdit.vm.$emit('update:modelValue', 'sub.example.com')
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0]).toBe('sub.example.com')
    expect(w.emitted('change')).toBeTruthy()
    expect(w.emitted('change')[0][0]).toBe('sub.example.com')
  })

  it('emits update:modelValue and change with the same value on every update', async () => {
    const w = wrap()
    const inlineEdit = w.findComponent({ name: 'InlineEdit' })
    await inlineEdit.vm.$emit('update:modelValue', 'first.example')
    await inlineEdit.vm.$emit('update:modelValue', 'second.example')
    expect(w.emitted('update:modelValue').map((call) => call[0])).toEqual([
      'first.example',
      'second.example',
    ])
    expect(w.emitted('change').map((call) => call[0])).toEqual(['first.example', 'second.example'])
  })
})

describe('Version', () => {
  const wrap = (props = {}) => mount(Version, { props: { modelValue: '1.0.0', ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays modelValue', () => {
    expect(wrap().text()).toContain('1.0.0')
  })

  it('emits both events on handleChange', () => {
    const w = wrap()
    w.vm.$.setupState.handleChange('2.0.0')
    expect(w.emitted('update:modelValue')[0][0]).toBe('2.0.0')
    expect(w.emitted('change')[0][0]).toBe('2.0.0')
  })
})
