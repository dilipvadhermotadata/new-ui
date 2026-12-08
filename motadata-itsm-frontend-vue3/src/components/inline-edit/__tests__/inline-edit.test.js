import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import InlineEdit from '../inline-edit.vue'

describe('InlineEdit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const createWrapper = (props = {}) =>
    mount(InlineEdit, {
      props: { modelValue: 'Test Value', ...props },
    })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays modelValue text when not editing', () => {
    const wrapper = createWrapper({ modelValue: 'Hello World' })
    expect(wrapper.text()).toContain('Hello World')
  })

  it('starts in non-editing mode', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.editing).toBe(false)
  })

  it('edit() switches to editing mode', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.edit()
    expect(state.editing).toBe(true)
  })

  it('edit() syncs tempValue with innerValue', () => {
    const wrapper = createWrapper({ modelValue: 'Original' })
    const state = wrapper.vm.$.setupState
    state.edit()
    expect(state.tempValue).toBe('Original')
  })

  it('cancelEdit resets editing to false', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.edit()
    state.cancelEdit()
    expect(state.editing).toBe(false)
  })

  it('cancelEdit emits cancel in addMode', () => {
    const wrapper = createWrapper({ addMode: true })
    const state = wrapper.vm.$.setupState
    state.cancelEdit()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('cancelEdit resets tempValue to innerValue', () => {
    const wrapper = createWrapper({ modelValue: 'Original' })
    const state = wrapper.vm.$.setupState
    state.edit()
    state.tempValue = 'Modified'
    state.cancelEdit()
    expect(state.tempValue).toBe('Original')
  })

  it('remove emits remove event', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.remove()
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('update emits update:modelValue with trimmed value when no updateFn', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.edit()
    state.tempValue = '  Updated Value  '
    state.update()
    expect(wrapper.emitted('update:modelValue')).toEqual([['Updated Value']])
    expect(state.editing).toBe(false)
  })

  it('update calls updateFn when provided', async () => {
    const updateFn = vi.fn().mockResolvedValue()
    const wrapper = createWrapper({ updateFn })
    const state = wrapper.vm.$.setupState
    state.edit()
    state.tempValue = 'New Value'
    state.update()
    expect(updateFn).toHaveBeenCalledWith('New Value')
    expect(state.processing).toBe(true)
  })

  it('update with updateFn sets processing false and editing false on success', async () => {
    const updateFn = vi.fn().mockResolvedValue()
    const wrapper = createWrapper({ updateFn })
    const state = wrapper.vm.$.setupState
    state.edit()
    state.tempValue = 'New'
    state.update()
    await vi.waitFor(() => {
      expect(state.processing).toBe(false)
      expect(state.editing).toBe(false)
    })
  })

  it('currentValue returns innerValue when not editing', () => {
    const wrapper = createWrapper({ modelValue: 'Test' })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toBe('Test')
  })

  it('currentValue returns tempValue when editing', () => {
    const wrapper = createWrapper({ modelValue: 'Test' })
    const state = wrapper.vm.$.setupState
    state.edit()
    state.tempValue = 'Draft'
    expect(state.currentValue).toBe('Draft')
  })

  it('validationRules uses custom rules when provided', () => {
    const wrapper = createWrapper({ rules: { required: true, max: 50 } })
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toEqual({ required: true, max: 50 })
  })

  it('validationRules defaults to required and short_text', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toEqual({ required: true, short_text: true })
  })

  it('hides edit/delete icons when disabled', () => {
    const wrapper = createWrapper({ disabled: true })
    expect(wrapper.find('.action').exists()).toBe(false)
  })

  it('lays out edit/remove actions as a vertically-centered, evenly-spaced flex row', () => {
    const wrapper = createWrapper()
    const action = wrapper.find('.action')
    expect(action.exists()).toBe(true)
    // Icons align vertically and space evenly.
    expect(action.classes()).toEqual(expect.arrayContaining(['flex', 'items-center', 'gap-2']))
    // The value + actions row is itself vertically centered.
    expect(action.element.parentElement.className).toContain('items-center')
  })

  it('hides delete icon when canDelete is false', () => {
    const wrapper = createWrapper({ canDelete: false })
    const icons = wrapper.findAll('.stub-MIcon')
    const timesIcon = icons.filter((i) => i.attributes('name') === 'times-circle')
    expect(timesIcon).toHaveLength(0)
  })

  it('starts in editing mode when addMode is true', () => {
    const wrapper = createWrapper({ addMode: true })
    const state = wrapper.vm.$.setupState
    expect(state.editing).toBe(true)
  })

  it('emits current-editing when editing changes', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.edit()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('current-editing')).toEqual([[true]])
  })

  it('updateValue sets currentValue', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.edit()
    state.updateValue('New Val')
    expect(state.tempValue).toBe('New Val')
  })

  // editWithError: used to validate inline (enter edit mode + surface the error) instead
  // of opening a separate drawer — e.g. the workflow header's name field on Save.
  it('exposes editWithError which enters edit mode', () => {
    const wrapper = createWrapper({ modelValue: '' })
    expect(typeof wrapper.vm.editWithError).toBe('function')
    wrapper.vm.editWithError('Workflow Name is required')
    expect(wrapper.vm.$.setupState.editing).toBe(true)
  })

  it('editWithError does not throw when called without a message', () => {
    const wrapper = createWrapper({ modelValue: '' })
    expect(() => wrapper.vm.editWithError()).not.toThrow()
    expect(wrapper.vm.$.setupState.editing).toBe(true)
  })

  it('editWithError emits current-editing(true)', async () => {
    const wrapper = createWrapper({ modelValue: '' })
    wrapper.vm.editWithError('required')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('current-editing')).toEqual([[true]])
  })

  // Entering edit mode must land the cursor in the field — otherwise the user has to
  // click a second time to type (reported on the workflow header name).
  describe('autofocus on edit', () => {
    // The real FlotoFormItem is a prop-less global stub with no focus(), so swap the
    // field ref for a spy after the form renders but before the deferred focus fires.
    const spyOnField = async (wrapper, extra = {}) => {
      const field = { focus: vi.fn(), addError: vi.fn(), ...extra }
      await wrapper.vm.$nextTick()
      wrapper.vm.$.setupState.optionTextField = field
      return field
    }

    it('edit() focuses the input once the field has rendered', async () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.edit()
      const field = await spyOnField(wrapper)
      expect(field.focus).not.toHaveBeenCalled()
      vi.advanceTimersByTime(100)
      expect(field.focus).toHaveBeenCalledTimes(1)
    })

    // How the workflow header wires its title/pencil: the item-renderer slot gets `edit`
    // as a click handler, so the slot path must focus too.
    it('the item-renderer slot edit handler focuses the input', async () => {
      const wrapper = mount(InlineEdit, {
        props: { modelValue: 'Test Value' },
        slots: {
          'item-renderer': `<template #item-renderer="{ edit }">
            <span class="custom-title" @click="edit">title</span>
          </template>`,
        },
      })
      await wrapper.find('.custom-title').trigger('click')
      const field = await spyOnField(wrapper)
      vi.advanceTimersByTime(100)
      expect(wrapper.vm.$.setupState.editing).toBe(true)
      expect(field.focus).toHaveBeenCalledTimes(1)
    })

    it('editWithError focuses the input before surfacing the error', async () => {
      const wrapper = createWrapper({ modelValue: '' })
      wrapper.vm.editWithError('Workflow Name is required')
      const field = await spyOnField(wrapper)
      vi.advanceTimersByTime(100)
      expect(field.focus).toHaveBeenCalledTimes(1)
      expect(field.addError).toHaveBeenCalledWith('Workflow Name is required')
      expect(field.focus.mock.invocationCallOrder[0]).toBeLessThan(
        field.addError.mock.invocationCallOrder[0]
      )
    })

    it('editWithError skips addError when no message is given', async () => {
      const wrapper = createWrapper({ modelValue: '' })
      wrapper.vm.editWithError()
      const field = await spyOnField(wrapper)
      vi.advanceTimersByTime(100)
      expect(field.focus).toHaveBeenCalledTimes(1)
      expect(field.addError).not.toHaveBeenCalled()
    })

    it('does not resurface an undelivered error on the next plain edit', async () => {
      const wrapper = createWrapper({ modelValue: '' })
      const state = wrapper.vm.$.setupState
      wrapper.vm.editWithError('Workflow Name is required')
      await wrapper.vm.$nextTick()
      // Field is gone before the deferred focus runs (cancelled inside the window).
      state.optionTextField = null
      vi.advanceTimersByTime(100)

      state.edit()
      const field = await spyOnField(wrapper)
      vi.advanceTimersByTime(100)
      expect(field.focus).toHaveBeenCalledTimes(1)
      expect(field.addError).not.toHaveBeenCalled()
    })

    it('does not throw when the field never renders (custom form-content slot)', async () => {
      const wrapper = mount(InlineEdit, {
        props: { modelValue: 'Test Value' },
        slots: { 'form-content': '<input class="custom-field" />' },
      })
      wrapper.vm.$.setupState.edit()
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.optionTextField).toBeNull()
      expect(() => vi.advanceTimersByTime(100)).not.toThrow()
    })
  })
})

// Detail-sidebar rows: no check/cross, clicking away decides.
describe('InlineEdit — auto-commit', () => {
  const createAuto = (props = {}, provide = {}) =>
    mount(InlineEdit, {
      props: { modelValue: 'Original', ...props },
      global: { provide },
      attachTo: document.body,
    })

  it('hides the save/cancel bar', () => {
    const wrapper = createAuto({ autoCommit: true })
    wrapper.vm.$.setupState.edit()
    return wrapper.vm.$nextTick().then(() => {
      expect(wrapper.find('.action-bar').exists()).toBe(false)
      wrapper.unmount()
    })
  })

  it('is switched on for every row by the provided flag', async () => {
    const wrapper = createAuto({}, { inlineEditAutoCommit: true })
    wrapper.vm.$.setupState.edit()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.action-bar').exists()).toBe(false)
    wrapper.unmount()
  })

  it('treats an untouched click-away as a cancel, not a save', async () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const wrapper = createAuto({ autoCommit: true, updateFn })
    const state = wrapper.vm.$.setupState
    state.edit()
    await wrapper.vm.$nextTick()

    document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(updateFn).not.toHaveBeenCalled()
    expect(state.editing).toBe(false)
    wrapper.unmount()
  })

  it('submits a changed value through the form on click-away', async () => {
    const wrapper = createAuto({ autoCommit: true })
    const state = wrapper.vm.$.setupState
    state.edit()
    await wrapper.vm.$nextTick()
    state.updateValue('Changed')
    const submit = vi.fn()
    state.formRef = { submit }

    document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(submit).toHaveBeenCalledTimes(1)
    // Still editing — the form decides, and a rejected value must stay put.
    expect(state.editing).toBe(true)
    wrapper.unmount()
  })

  it('ignores a click inside its own box', async () => {
    const wrapper = createAuto({ autoCommit: true })
    const state = wrapper.vm.$.setupState
    state.edit()
    await wrapper.vm.$nextTick()

    wrapper.element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(state.editing).toBe(true)
    wrapper.unmount()
  })

  it('does nothing on click-away when auto-commit is off', async () => {
    const wrapper = createAuto()
    const state = wrapper.vm.$.setupState
    state.edit()
    await wrapper.vm.$nextTick()

    document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(state.editing).toBe(true)
    wrapper.unmount()
  })
})
