import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PathEntryForm from '../path-entry-form.vue'

describe('packages/path-entry-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(PathEntryForm)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name PatchEntryForm', () => {
    const wrapper = mount(PathEntryForm)
    expect(wrapper.vm.$options.name).toBe('PatchEntryForm')
  })

  it('initializes formData from defaultValue prop', () => {
    const wrapper = mount(PathEntryForm, {
      props: { defaultValue: { path: '/srv/share', id: 7 } },
    })
    expect(wrapper.vm.$.setupState.formData.path).toBe('/srv/share')
    expect(wrapper.vm.$.setupState.formData.id).toBe(7)
  })

  it('updates formData when defaultValue prop changes', async () => {
    const wrapper = mount(PathEntryForm, {
      props: { defaultValue: { path: '/old' } },
    })
    await wrapper.setProps({ defaultValue: { path: '/new' } })
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData.path).toBe('/new')
  })

  it('hide() resets formData and closes popover', () => {
    const wrapper = mount(PathEntryForm, {
      props: { defaultValue: { path: '/initial' } },
    })
    wrapper.vm.$.setupState.isPopoverOpen = true
    wrapper.vm.$.setupState.formData = { path: '/changed' }
    wrapper.vm.$.setupState.hide()
    expect(wrapper.vm.$.setupState.isPopoverOpen).toBe(false)
    expect(wrapper.vm.$.setupState.formData).toEqual({ path: '/initial' })
  })

  it('handleHide() emits hide and resets formData', () => {
    const wrapper = mount(PathEntryForm, {
      props: { defaultValue: { path: '/initial' } },
    })
    wrapper.vm.$.setupState.formData = { path: '/changed' }
    wrapper.vm.$.setupState.handleHide()
    expect(wrapper.emitted('hide')).toHaveLength(1)
    expect(wrapper.vm.$.setupState.formData).toEqual({ path: '/initial' })
  })

  it('onSubmit emits submit with formData and hides popover', () => {
    const wrapper = mount(PathEntryForm, {
      props: { defaultValue: { path: '/x' } },
    })
    wrapper.vm.$.setupState.formData = { path: '/typed' }
    wrapper.vm.$.setupState.onSubmit()
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('submit')[0][0]).toEqual({ path: '/typed' })
    expect(wrapper.vm.$.setupState.isPopoverOpen).toBe(false)
  })

  it('handleShow focuses inputRef after timeout', () => {
    vi.useFakeTimers()
    const wrapper = mount(PathEntryForm)
    const focus = vi.fn()
    wrapper.vm.$.setupState.inputRef = { focus }
    wrapper.vm.$.setupState.handleShow()
    vi.advanceTimersByTime(500)
    expect(focus).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleShow tolerates missing inputRef', () => {
    vi.useFakeTimers()
    const wrapper = mount(PathEntryForm)
    wrapper.vm.$.setupState.inputRef = null
    expect(() => {
      wrapper.vm.$.setupState.handleShow()
      vi.advanceTimersByTime(500)
    }).not.toThrow()
    vi.useRealTimers()
  })

  it('disabled prop defaults to false', () => {
    const wrapper = mount(PathEntryForm)
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('defaultValue defaults to empty object', () => {
    const wrapper = mount(PathEntryForm)
    expect(wrapper.props('defaultValue')).toEqual({})
  })
  describe('v-model bindings', () => {
    // MInput + its FlotoFormItem both live in MPopover's #content slot; the global
    // stub renders only the default slot, so override it locally.
    const mountOpen = (props = {}) =>
      mount(PathEntryForm, {
        props,
        global: {
          stubs: {
            MPopover: {
              name: 'MPopover',
              props: ['open'],
              emits: ['update:open'],
              template: '<div><slot name="trigger" /><slot name="content" /></div>',
            },
          },
        },
      })

    it('MInput: update:modelValue writes formData.path', async () => {
      const wrapper = mountOpen({ defaultValue: { path: '/old' } })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', '/srv/new')
      expect(wrapper.vm.$.setupState.formData.path).toBe('/srv/new')
    })

    it('path FlotoFormItem: update:modelValue writes the same formData.path field', async () => {
      const wrapper = mountOpen({ defaultValue: { path: '/old' } })
      await wrapper
        .findComponent({ name: 'FlotoFormItem' })
        .vm.$emit('update:modelValue', '/srv/other')
      expect(wrapper.vm.$.setupState.formData.path).toBe('/srv/other')
    })

    it('MPopover: update:open writes isPopoverOpen', async () => {
      const wrapper = mountOpen()
      expect(wrapper.vm.$.setupState.isPopoverOpen).toBe(false)
      await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('update:open', true)
      expect(wrapper.vm.$.setupState.isPopoverOpen).toBe(true)
    })
  })
})
