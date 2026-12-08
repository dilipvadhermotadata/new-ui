import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref, nextTick } from 'vue'

const isRtl = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl }),
}))

vi.mock('@/components/color-picker.vue', () => ({
  default: {
    name: 'ColorPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-ColorPicker" />',
  },
}))

const flotoFormItemStub = {
  name: 'FlotoFormItem',
  props: ['rules', 'modelValue', 'label', 'placeholder', 'type'],
  template: '<div class="stub-FlotoFormItem"><slot /></div>',
}

const flotoFormStub = {
  name: 'FlotoForm',
  props: ['layout'],
  emits: ['submit'],
  template:
    '<form class="stub-FlotoForm" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const mPopoverStub = {
  name: 'MPopover',
  props: ['open', 'trigger', 'overlayClassName', 'placement', 'overlayStyle'],
  emits: ['update:open', 'hide'],
  template:
    '<div class="stub-MPopover" :data-placement="placement" :data-open="open"><slot name="trigger" /><slot name="content" /></div>',
}

import SingleEntryForm from '../single-entry-form.vue'

const mountForm = (props = {}) =>
  mount(SingleEntryForm, {
    props,
    global: {
      stubs: {
        FlotoForm: flotoFormStub,
        FlotoFormItem: flotoFormItemStub,
        MPopover: mPopoverStub,
      },
    },
  })

describe('components/single-entry-form.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    isRtl.value = false
  })

  it('renders the popover wrapper', () => {
    expect(mountForm().find('.stub-MPopover').exists()).toBe(true)
  })

  it('starts closed (isOpen=false)', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('seeds formData from defaultValue on mount', () => {
    const wrapper = mountForm({ defaultValue: { name: 'Existing', color: '#abc' } })
    expect(wrapper.vm.$.setupState.formData).toEqual({ name: 'Existing', color: '#abc' })
  })

  it('uses bottomLeft placement when not RTL', () => {
    const wrapper = mountForm()
    expect(wrapper.find('.stub-MPopover').attributes('data-placement')).toBe('bottomLeft')
  })

  it('uses bottomRight placement when isRtl is true', async () => {
    isRtl.value = true
    const wrapper = mountForm()
    await nextTick()
    expect(wrapper.find('.stub-MPopover').attributes('data-placement')).toBe('bottomRight')
  })

  it('renders the color picker only when useColor is true', () => {
    const without = mountForm({ useColor: false })
    expect(without.findComponent({ name: 'ColorPicker' }).exists()).toBe(false)
    const withColor = mountForm({ useColor: true })
    expect(withColor.findComponent({ name: 'ColorPicker' }).exists()).toBe(true)
  })

  it('renders a description form item only when useDescription is true', () => {
    const without = mountForm({ useDescription: false })
    expect(without.findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(1)
    const withDesc = mountForm({ useDescription: true })
    expect(withDesc.findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(2)
  })

  it('updates formData when defaultValue prop changes', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'A' } })
    await wrapper.setProps({ defaultValue: { name: 'B', color: '#def' } })
    expect(wrapper.vm.$.setupState.formData).toEqual({ name: 'B', color: '#def' })
  })

  it('resets formData to defaultValue when popover opens', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'Original' } })
    // simulate user typing into formData
    wrapper.vm.$.setupState.formData.name = 'TypedOver'
    expect(wrapper.vm.$.setupState.formData.name).toBe('TypedOver')
    // open the popover
    wrapper.vm.$.setupState.isOpen = true
    await nextTick()
    expect(wrapper.vm.$.setupState.formData).toEqual({ name: 'Original' })
  })

  it('submitting emits "submit" with formData and closes the popover', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'Hello' } })
    wrapper.vm.$.setupState.isOpen = true
    await nextTick()
    await wrapper.find('.stub-FlotoForm').trigger('submit')
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('submit')[0][0]).toEqual({ name: 'Hello' })
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('onHide emits "hide" and resets formData to defaultValue', () => {
    const wrapper = mountForm({ defaultValue: { name: 'Reset' } })
    wrapper.vm.$.setupState.formData.name = 'Dirty'
    wrapper.findComponent({ name: 'MPopover' }).vm.$emit('hide')
    expect(wrapper.emitted('hide')).toHaveLength(1)
    expect(wrapper.vm.$.setupState.formData).toEqual({ name: 'Reset' })
  })

  it('exposes both Save and Update labels via the submit slot — Save when no id', () => {
    const wrapper = mountForm({ defaultValue: {} })
    expect(wrapper.text()).toContain('save')
    expect(wrapper.text()).not.toContain('update')
  })

  it('exposes Update label when defaultValue.id is set', () => {
    const wrapper = mountForm({ defaultValue: { id: 1, name: 'Edit me' } })
    expect(wrapper.text()).toContain('update')
  })

  it('renders the trigger slot content', () => {
    const wrapper = mount(SingleEntryForm, {
      slots: { trigger: '<button class="my-trigger">Open</button>' },
      global: {
        stubs: {
          FlotoForm: flotoFormStub,
          FlotoFormItem: flotoFormItemStub,
          MPopover: mPopoverStub,
        },
      },
    })
    expect(wrapper.find('.my-trigger').exists()).toBe(true)
  })

  it('renders the heading slot content', () => {
    const wrapper = mount(SingleEntryForm, {
      slots: { heading: 'Add Risk Type' },
      global: {
        stubs: {
          FlotoForm: flotoFormStub,
          FlotoFormItem: flotoFormItemStub,
          MPopover: mPopoverStub,
        },
      },
    })
    expect(wrapper.text()).toContain('Add Risk Type')
  })
})
