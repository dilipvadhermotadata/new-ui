import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../utils/keyevents', () => ({
  keyEvents: {
    ARROW_DOWN: 'ArrowDown',
    ARROW_UP: 'ArrowUp',
    ARROW_LEFT: 'ArrowLeft',
    ARROW_RIGHT: 'ArrowRight',
    ENTER: 'Enter',
    SPACE: ' ',
  },
}))

vi.mock('./MarkedContent.vue', () => ({
  default: {
    name: 'MarkedContent',
    template: '<div><slot /></div>',
    props: ['content', 'highlightTerm'],
  },
}))

vi.mock('../_base-dot.vue', () => ({
  default: { name: 'BaseDot', template: '<span />' },
}))

import TreeList from '../TreeList.vue'

describe('TreeList', () => {
  const sampleOptions = [
    { id: 1, name: 'Item 1', children: [] },
    { id: 2, name: 'Item 2', children: [{ id: 3, name: 'Child 1', children: [] }] },
  ]

  const mountComponent = (props = {}) =>
    shallowMount(TreeList, {
      props: {
        options: sampleOptions,
        ...props,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name TreeList', () => {
    expect(mountComponent().vm.$options.name).toBe('TreeList')
  })

  it('renders options as tree items', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('Item 1')
    expect(wrapper.text()).toContain('Item 2')
  })

  it('shows no-data slot when options are empty and showNoData is true', () => {
    const wrapper = mountComponent({ options: [], showNoData: true })
    expect(wrapper.text()).toContain('No data available')
  })

  it('does not show no-data when showNoData is false', () => {
    const wrapper = mountComponent({ options: [], showNoData: false })
    expect(wrapper.text()).not.toContain('No data available')
  })

  it('isSelected returns true for matching value', () => {
    const wrapper = mountComponent({ value: 1 })
    const state = wrapper.vm.$.setupState
    expect(state.isSelected({ id: 1 })).toBe(true)
    expect(state.isSelected({ id: 2 })).toBe(false)
  })

  it('isSelected supports array value for multiple mode', () => {
    const wrapper = mountComponent({ value: [1, 3], multiple: true })
    const state = wrapper.vm.$.setupState
    expect(state.isSelected({ id: 1 })).toBe(true)
    expect(state.isSelected({ id: 2 })).toBe(false)
    expect(state.isSelected({ id: 3 })).toBe(true)
  })

  it('isDisabled returns true for parent nodes when onlyLeafNodeSelectable', () => {
    const wrapper = mountComponent({ onlyLeafNodeSelectable: true })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled({ children: [{ id: 3 }] })).toBeTruthy()
    expect(state.isDisabled({ children: [] })).toBeFalsy()
  })

  it('toggleExpanded toggles the expanded state', () => {
    const option = { id: 1, expanded: false, children: [{ id: 2 }] }
    const wrapper = mountComponent({ options: [option] })
    wrapper.vm.$.setupState.toggleExpanded(option)
    expect(option.expanded).toBe(true)
    wrapper.vm.$.setupState.toggleExpanded(option)
    expect(option.expanded).toBe(false)
  })

  // ── handleOptionClick / handleSelectionChange ──
  it('handleOptionClick triggers change for single mode', () => {
    const wrapper = mountComponent({ value: 5 })
    const state = wrapper.vm.$.setupState
    state.handleOptionClick({ id: 1, children: [] })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
  })

  it('handleOptionClick does nothing when disabled (parent + onlyLeafNodeSelectable)', () => {
    const wrapper = mountComponent({ onlyLeafNodeSelectable: true })
    const state = wrapper.vm.$.setupState
    state.handleOptionClick({ id: 1, children: [{ id: 2 }] })
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleOptionClick does nothing when already selected in single mode', () => {
    const wrapper = mountComponent({ value: 1 })
    const state = wrapper.vm.$.setupState
    state.handleOptionClick({ id: 1, children: [] })
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleSelectionChange triggers change for leaf in single mode', () => {
    const wrapper = mountComponent({ value: undefined })
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange({ id: 1, children: [] })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
  })

  it('handleSelectionChange skips when disabled', () => {
    const wrapper = mountComponent({ onlyLeafNodeSelectable: true })
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange({ id: 1, children: [{ id: 2 }] })
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  // ── isRtl/getVisibleOptions computeds ──
  it('isRtl computed returns false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isRtl).toBe(false)
  })

  it('getVisibleOptions flattens expanded children', () => {
    const wrapper = mountComponent({
      options: [
        { id: 1, name: 'A', children: [{ id: 11, name: 'A1' }], expanded: true },
        { id: 2, name: 'B', children: [] },
      ],
    })
    const flat = wrapper.vm.$.setupState.getVisibleOptions
    expect(flat.map((o) => o.id)).toEqual([1, 11, 2])
  })

  it('getVisibleOptions skips collapsed children', () => {
    const wrapper = mountComponent({
      options: [
        { id: 1, name: 'A', children: [{ id: 11, name: 'A1' }], expanded: false },
      ],
    })
    const flat = wrapper.vm.$.setupState.getVisibleOptions
    expect(flat.map((o) => o.id)).toEqual([1])
  })

  // ── findOptionById ──
  it('findOptionById matches by tree-option-${id}', () => {
    const wrapper = mountComponent({
      options: [{ id: 7, name: 'X', children: [] }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.findOptionById('tree-option-7')).toEqual({ id: 7, name: 'X', children: [] })
    expect(state.findOptionById('tree-option-99')).toBeUndefined()
  })

  // ── handleKeyDown ──
  it('handleKeyDown does nothing when no focused option', () => {
    const wrapper = mountComponent()
    const event = { key: 'ArrowDown', preventDefault: vi.fn() }
    // Active element has no matching id
    expect(() => wrapper.vm.$.setupState.handleKeyDown(event)).not.toThrow()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  const setupFocusable = (id) => {
    const div = document.createElement('div')
    div.id = `tree-option-${id}`
    div.setAttribute('tabindex', '0')
    div.setAttribute('role', 'treeitem')
    document.body.appendChild(div)
    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      get: () => div,
    })
    return div
  }
  const restoreActiveElement = () => {
    delete document.activeElement
  }

  it('handleKeyDown ArrowRight expands when option has children', () => {
    const opt = { id: 1, name: 'A', children: [{ id: 2 }], expanded: false }
    const wrapper = mountComponent({ options: [opt] })
    const div = setupFocusable(1)
    const event = { key: 'ArrowRight', preventDefault: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(opt.expanded).toBe(true)
    expect(event.preventDefault).toHaveBeenCalled()
    document.body.removeChild(div)
    restoreActiveElement()
  })

  it('handleKeyDown ArrowLeft collapses when expanded with children', () => {
    const opt = { id: 1, name: 'A', children: [{ id: 2 }], expanded: true }
    const wrapper = mountComponent({ options: [opt] })
    const div = setupFocusable(1)
    const event = { key: 'ArrowLeft', preventDefault: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(opt.expanded).toBe(false)
    document.body.removeChild(div)
    restoreActiveElement()
  })

  it('handleKeyDown Enter triggers handleOptionClick', () => {
    const opt = { id: 1, name: 'A', children: [] }
    const wrapper = mountComponent({ options: [opt] })
    const div = setupFocusable(1)
    const event = { key: 'Enter', preventDefault: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    document.body.removeChild(div)
    restoreActiveElement()
  })

  it('handleKeyDown Space triggers handleOptionClick', () => {
    const opt = { id: 1, name: 'A', children: [] }
    const wrapper = mountComponent({ options: [opt] })
    const div = setupFocusable(1)
    const event = { key: ' ', preventDefault: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    document.body.removeChild(div)
    restoreActiveElement()
  })

  it('handleKeyDown ArrowDown moves to next option', () => {
    const opts = [
      { id: 1, name: 'A', children: [] },
      { id: 2, name: 'B', children: [] },
    ]
    const wrapper = mountComponent({ options: opts })
    const div = setupFocusable(1)
    const div2 = document.createElement('div')
    div2.id = 'tree-option-2'
    document.body.appendChild(div2)
    const event = { key: 'ArrowDown', preventDefault: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    document.body.removeChild(div)
    document.body.removeChild(div2)
    restoreActiveElement()
  })

  it('handleKeyDown ArrowUp on first item still preventDefaults', () => {
    const opt = { id: 1, name: 'A', children: [] }
    const wrapper = mountComponent({ options: [opt] })
    const div = setupFocusable(1)
    const event = { key: 'ArrowUp', preventDefault: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    document.body.removeChild(div)
    restoreActiveElement()
  })

  it('focusOption sets focus on a matching DOM element', () => {
    const opt = { id: 1, name: 'A', children: [] }
    const wrapper = mountComponent({ options: [opt] })
    const div = document.createElement('div')
    div.id = 'tree-option-1'
    div.setAttribute('role', 'treeitem')
    document.body.appendChild(div)
    wrapper.vm.$.setupState.focusOption(opt)
    expect(div.getAttribute('tabindex')).toBe('0')
    document.body.removeChild(div)
  })

  it('focusOption does nothing when no matching element', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.$.setupState.focusOption({ id: 999 })).not.toThrow()
  })
})
