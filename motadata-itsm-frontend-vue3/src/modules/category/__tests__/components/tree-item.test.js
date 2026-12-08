/**
 * Test type: Component
 * Covers: tree-item.vue — FlotoDot color binding, item title rendering,
 * named slot pass-through, remove emit.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TreeItem from '../../components/tree-item.vue'

const baseCategory = { id: 1, name: 'Hardware', color: '#ff0000' }

const tooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-tooltip"><slot name="trigger" /><slot /></div>',
}

const mountTree = (props = {}, opts = {}) =>
  mount(TreeItem, {
    props: { category: baseCategory, ...props },
    ...opts,
    global: {
      stubs: { MTooltip: tooltipStub },
      ...(opts.global || {}),
    },
  })

describe('TreeItem', () => {
  it('renders the category name', () => {
    const wrapper = mountTree()
    expect(wrapper.text()).toContain('Hardware')
  })

  it('passes the category color and size 12 to FlotoDot', () => {
    const wrapper = mountTree()
    const dot = wrapper.findComponent({ name: 'FlotoDot' })
    expect(dot.exists()).toBe(true)
    expect(dot.attributes('bg')).toBe('#ff0000')
    expect(dot.attributes('size')).toBe('12')
  })

  it('emits remove with the full category when delete button click is fired', async () => {
    const wrapper = mountTree()
    const removeButton = wrapper.findComponent({ name: 'MButton' })
    expect(removeButton.exists()).toBe(true)
    removeButton.vm.$emit('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('remove')).toEqual([[baseCategory]])
  })

  it.each([
    'prefix-action',
    'item-short-action',
    'item-add-action',
    'edit-action',
  ])('renders content from named slot %s', (slotName) => {
    const wrapper = mountTree({}, {
      slots: {
        [slotName]: `<span class="${slotName}-marker">SLOT_${slotName}</span>`,
      },
    })
    expect(wrapper.html()).toContain(`SLOT_${slotName}`)
  })

  it('does not emit on initial render', () => {
    const wrapper = mountTree()
    expect(wrapper.emitted('remove')).toBeUndefined()
  })
})
