import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverableAction',
    render() {
      return h(
        'div',
        { class: 'stub-HoverableAction' },
        this.$slots.default?.({
          stickAction: () => {},
          unstickAction: () => {},
        })
      )
    },
  },
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'itemStyle'],
    emits: ['update:modelValue', 'current-editing'],
    render() {
      return h(
        'div',
        { class: 'stub-InlineEdit', 'data-name': this.modelValue },
        this.$slots['item-renderer']?.({ edit: () => this.$emit('current-editing', true) })
      )
    },
  },
}))

vi.mock('@/components/color-picker.vue', () => ({
  default: {
    name: 'ColorPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    render() {
      return h('div', {
        class: 'stub-ColorPicker',
        'data-color': this.modelValue,
      })
    },
  },
}))

vi.mock('../status-form.vue', () => ({
  default: {
    name: 'StatusForm',
    props: ['defaultValue', 'moduleName'],
    emits: ['submit'],
    render() {
      return h(
        'div',
        { class: 'stub-StatusForm', 'data-default-id': this.defaultValue?.id },
        this.$slots.default?.()
      )
    },
  },
}))

import StatusItem from '../status-item.vue'

const baseStatus = {
  id: 1,
  name: 'Open',
  color: '#a5bad0',
  systemName: 'Open',
  canEdit: true,
  canDelete: true,
  default: false,
  runSla: false,
  runUc: false,
}

function mountItem(props = {}) {
  return mount(StatusItem, {
    props: {
      moduleName: 'problem',
      status: baseStatus,
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MIcon: { template: '<i class="m-icon"></i>' },
        MButton: {
          name: 'MButton',
          template: '<button :class="$attrs.class"><slot /></button>',
        },
        MSwitch: {
          name: 'MSwitch',
          props: ['checked', 'disabled'],
          emits: ['change'],
          template:
            '<input type="checkbox" class="m-switch" :id="$attrs.id" :data-checked="checked" :data-disabled="disabled" @change="$emit(\'change\', $event.target.checked)" />',
        },
        FlotoDeleteBtn: {
          name: 'FlotoDeleteBtn',
          props: ['size', 'message', 'onlyIcon'],
          emits: ['confirm', 'trigger', 'cancel'],
          template:
            '<button class="floto-delete-btn" @click="$emit(\'confirm\', \'forwarded\')"></button>',
        },
      },
    },
  })
}

describe('status-item.vue', () => {
  describe('edit affordance', () => {
    it('shows StatusForm-wrapped edit button when moduleName=request and canEdit', () => {
      const wrapper = mountItem({
        moduleName: 'request',
        status: { ...baseStatus, canEdit: true },
      })
      expect(wrapper.find('.stub-StatusForm').exists()).toBe(true)
    })

    it('shows the inline edit button (no StatusForm wrapper) for non-request modules', () => {
      const wrapper = mountItem({ moduleName: 'problem', status: { ...baseStatus, canEdit: true } })
      expect(wrapper.find('.stub-StatusForm').exists()).toBe(false)
      expect(wrapper.find('#edit-icon').exists()).toBe(true)
    })

    it('hides the edit button entirely when canEdit is false', () => {
      const wrapper = mountItem({ status: { ...baseStatus, canEdit: false } })
      expect(wrapper.find('#edit-icon').exists()).toBe(false)
    })

    it('hides edit when disabled prop is true (HoverableAction is not rendered)', () => {
      const wrapper = mountItem({ disabled: true })
      expect(wrapper.find('.stub-HoverableAction').exists()).toBe(false)
    })
  })

  describe('delete affordance', () => {
    it('renders the delete button only when canDelete && !default', () => {
      const wrapper = mountItem({ status: { ...baseStatus, canDelete: true, default: false } })
      expect(wrapper.find('.floto-delete-btn').exists()).toBe(true)
    })

    it('hides the delete button when status.default is true', () => {
      const wrapper = mountItem({ status: { ...baseStatus, canDelete: true, default: true } })
      expect(wrapper.find('.floto-delete-btn').exists()).toBe(false)
    })

    it('hides the delete button when canDelete is false', () => {
      const wrapper = mountItem({ status: { ...baseStatus, canDelete: false } })
      expect(wrapper.find('.floto-delete-btn').exists()).toBe(false)
    })

    it('emits remove with the status payload when delete confirms', async () => {
      const wrapper = mountItem()
      await wrapper.find('.floto-delete-btn').trigger('click')
      expect(wrapper.emitted('remove')?.[0]?.[0]).toEqual(baseStatus)
    })
  })

  describe('SLA / UC switches', () => {
    it('renders the SLA + UC switches only when useSla=true', () => {
      const without = mountItem({ useSla: false })
      expect(without.find('#run-sla').exists()).toBe(false)
      expect(without.find('#run-uc').exists()).toBe(false)

      const wrapper = mountItem({ useSla: true })
      expect(wrapper.find('#run-sla').exists()).toBe(true)
      expect(wrapper.find('#run-uc').exists()).toBe(true)
    })

    it('disables run-sla / run-uc switches for Open / Closed / Resolved system names', () => {
      const open = mountItem({
        useSla: true,
        status: { ...baseStatus, systemName: 'Open' },
      })
      expect(open.find('#run-sla').attributes('data-disabled')).toBe('true')

      const closed = mountItem({
        useSla: true,
        status: { ...baseStatus, systemName: 'Closed' },
      })
      expect(closed.find('#run-uc').attributes('data-disabled')).toBe('true')

      const resolved = mountItem({
        useSla: true,
        status: { ...baseStatus, systemName: 'Resolved' },
      })
      expect(resolved.find('#run-sla').attributes('data-disabled')).toBe('true')
    })

    it('enables run-sla / run-uc for arbitrary custom system names', () => {
      const wrapper = mountItem({
        useSla: true,
        status: { ...baseStatus, systemName: 'InProgress' },
      })
      expect(wrapper.find('#run-sla').attributes('data-disabled')).toBe('false')
      expect(wrapper.find('#run-uc').attributes('data-disabled')).toBe('false')
    })

    it('emits update with merged runSla when the run-sla switch changes', async () => {
      const wrapper = mountItem({ useSla: true })
      await wrapper.find('#run-sla').setValue(true)
      const payload = wrapper.emitted('update')?.[0]?.[0]
      expect(payload).toMatchObject({ id: 1, runSla: true })
    })

    it('emits update with merged runUc when the run-uc switch changes', async () => {
      const wrapper = mountItem({ useSla: true })
      await wrapper.find('#run-uc').setValue(true)
      const payload = wrapper.emitted('update')?.[0]?.[0]
      expect(payload).toMatchObject({ id: 1, runUc: true })
    })
  })

  describe('default switch', () => {
    it('renders the default switch when hideDefaultAction=false', () => {
      const wrapper = mountItem({ hideDefaultAction: false })
      expect(wrapper.find('#default').exists()).toBe(true)
    })

    it('hides the default switch when hideDefaultAction=true', () => {
      const wrapper = mountItem({ hideDefaultAction: true })
      expect(wrapper.find('#default').exists()).toBe(false)
    })

    it('disables the default switch when status is already default', () => {
      const wrapper = mountItem({ status: { ...baseStatus, default: true, canDelete: false } })
      expect(wrapper.find('#default').attributes('data-disabled')).toBe('true')
    })

    it('emits update with merged default flag', async () => {
      const wrapper = mountItem()
      await wrapper.find('#default').setValue(true)
      const payload = wrapper.emitted('update')?.[0]?.[0]
      expect(payload).toMatchObject({ id: 1, default: true })
    })
  })

  describe('name and color', () => {
    it('emits update with merged name when InlineEdit emits update:modelValue', async () => {
      const wrapper = mountItem()
      await wrapper.findComponent({ name: 'InlineEdit' }).vm.$emit('update:modelValue', 'Renamed')
      const payload = wrapper.emitted('update')?.[0]?.[0]
      expect(payload).toMatchObject({ id: 1, name: 'Renamed' })
    })

    it('emits update with merged color when ColorPicker emits update:modelValue', async () => {
      const wrapper = mountItem()
      const picker = wrapper.findComponent({ name: 'ColorPicker' })
      await picker.vm.$emit('update:modelValue', '#000000')
      const payload = wrapper.emitted('update')?.[0]?.[0]
      expect(payload).toMatchObject({ id: 1, color: '#000000' })
    })

    it('forwards InlineEdit current-editing as current-editing on the wrapper', async () => {
      const wrapper = mountItem()
      await wrapper.findComponent({ name: 'InlineEdit' }).vm.$emit('current-editing', true)
      expect(wrapper.emitted('current-editing')?.[0]?.[0]).toBe(true)
    })
  })
})
