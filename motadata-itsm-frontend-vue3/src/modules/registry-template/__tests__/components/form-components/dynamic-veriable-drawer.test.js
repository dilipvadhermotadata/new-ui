/**
 * Test type: Component
 * Covers: dynamic-veriable-drawer.vue — disabled-gated trigger,
 * drawer open state, and the change emit on add-selection.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../../components/form-components/dynamic-variable-list.vue', () => ({
  default: {
    name: 'DynamicVariableList',
    emits: ['selection-change'],
    template: '<div class="stub-list" />',
  },
}))

import DynamicVariableDrawer from '../../../components/form-components/dynamic-veriable-drawer.vue'

const drawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  template:
    '<div class="stub-drawer" :data-open="open"><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
}

const tooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-tooltip"><slot name="trigger" /><slot /></div>',
}

const anchorStub = {
  name: 'FlotoAnchorLink',
  template: '<a class="stub-anchor" @click="$emit(\'click\')"><slot /></a>',
}

const buttonStub = {
  name: 'MButton',
  template: '<button class="stub-button" @click="$emit(\'click\')"><slot /></button>',
}

const mountDrawer = (props = {}) =>
  mount(DynamicVariableDrawer, {
    props,
    global: {
      stubs: {
        FlotoDrawer: drawerStub,
        MTooltip: tooltipStub,
        FlotoAnchorLink: anchorStub,
        MButton: buttonStub,
      },
    },
  })

describe('DynamicVariableDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders with the drawer initially closed', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('false')
  })

  it('opens the drawer after the 400ms trigger delay', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('.stub-anchor').trigger('click')
    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('false')

    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('true')
  })

  it('does NOT open the drawer when disabled', async () => {
    const wrapper = mountDrawer({ disabled: true })
    await wrapper.find('.stub-anchor').trigger('click')
    await vi.advanceTimersByTimeAsync(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('false')
  })

  it('emits change with selected variableName and closes drawer on Add', async () => {
    const wrapper = mountDrawer()

    await wrapper.find('.stub-anchor').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    const list = wrapper.findComponent({ name: 'DynamicVariableList' })
    await list.vm.$emit('selection-change', [{ variableName: '$foo' }])
    await wrapper.vm.$nextTick()

    const addButton = wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.text() === 'add')
    addButton.vm.$emit('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('change')).toEqual([['$foo']])
    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('false')
  })

  it('closes the drawer when the drawer emits hide (cancel/dismiss path)', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('.stub-anchor').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('true')

    await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.stub-drawer').attributes('data-open')).toBe('false')
  })

  it('Add is disabled and clicking it does not throw or emit change when nothing is selected (TFS-46134)', async () => {
    const wrapper = mountDrawer()

    await wrapper.find('.stub-anchor').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    const addButton = wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.text() === 'add')
    expect(addButton.attributes('disabled')).not.toBeUndefined()

    expect(() => addButton.vm.$emit('click')).not.toThrow()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('passes disabled to the trigger MIcon prop', () => {
    const wrapper = mountDrawer({ disabled: true })
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
    expect(icon.attributes('disabled') !== undefined || icon.props('disabled') === true).toBe(true)
  })
})
