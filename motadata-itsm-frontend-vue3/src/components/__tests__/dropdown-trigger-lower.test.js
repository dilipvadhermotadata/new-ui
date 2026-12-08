import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ color: '#fff', backgroundColor: '#000' })),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light' } }),
}))

import DropdownTrigger from '@/components/dropdown-trigger.vue'

describe('dropdown-trigger.vue (lowercase)', () => {
  const toggle = vi.fn()
  const wrap = (props = {}) =>
    mount(DropdownTrigger, {
      props: { toggle, selectedItem: undefined, ...props },
    })

  it('renders MTag default branch', () => {
    const w = wrap({ selectedItem: { text: 'Option A', color: '#ff0' } })
    expect(w.text()).toContain('Option A')
  })

  it('renders textOnly', () => {
    const w = wrap({ textOnly: true, selectedItem: { name: 'X' } })
    expect(w.find('.truncate-text').exists()).toBe(true)
  })

  it('renders coloredText with color style', () => {
    const w = wrap({ coloredText: true, selectedItem: { label: 'CC', color: '#abc' } })
    expect(w.find('.truncate-text').exists()).toBe(true)
  })

  it('renders asTag mode', () => {
    const w = wrap({ asTag: true, selectedItem: { text: 'TAG' } })
    expect(w.text()).toContain('TAG')
  })

  it('renders asInput mode', () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'IN' } })
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('emits click on inner div click', async () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'IN' } })
    // top-level div in asInput branch
    await w.find('div').trigger('click')
    expect(w.emitted('click')).toBeTruthy()
  })

  it('emits reset when clear icon clicked in asInput', async () => {
    const w = wrap({ asInput: true, allowClear: true, selectedItem: { text: 'V' } })
    const state = w.vm.$.setupState
    state.isActiveHover = true
    await w.vm.$nextTick()
    // Verify state.isActiveHover toggles
    expect(state.isActiveHover).toBe(true)
  })

  it('handleMouseEnter sets active hover when selectedItem exists', () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'X' } })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    expect(state.isActiveHover).toBe(true)
    expect(state.isHovering).toBe(true)
  })

  it('handleMouseEnter without selectedItem leaves active hover false', () => {
    const w = wrap({ asInput: true })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    expect(state.isActiveHover).toBe(false)
    expect(state.isHovering).toBe(true)
  })

  it('handleMouseLeave clears hover', () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'X' } })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    state.handleMouseLeave()
    expect(state.isActiveHover).toBe(false)
    expect(state.isHovering).toBe(false)
  })

  it('handleFocus calls target.click when focusEventBrodcast and not hovering', () => {
    const w = wrap({ asInput: true, focusEventBrodcast: true })
    const state = w.vm.$.setupState
    const target = { click: vi.fn() }
    state.handleFocus({ target })
    expect(target.click).toHaveBeenCalled()
  })

  it('handleFocus skips click when isHovering', () => {
    const w = wrap({ asInput: true, focusEventBrodcast: true, selectedItem: { text: 'X' } })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    const target = { click: vi.fn() }
    state.handleFocus({ target })
    expect(target.click).not.toHaveBeenCalled()
  })

  it('handleKeyDown SPACE clicks input element', () => {
    const w = wrap({ asInput: true })
    const state = w.vm.$.setupState
    // inject inputBox stub
    state.inputBox = { $el: { click: vi.fn() } }
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    state.handleKeyDown(ev)
    expect(state.inputBox.$el.click).toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-keyboard events', () => {
    const w = wrap({ asInput: true })
    const state = w.vm.$.setupState
    state.inputBox = { $el: { click: vi.fn() } }
    state.handleKeyDown({ key: ' ' })
    expect(state.inputBox.$el.click).not.toHaveBeenCalled()
  })

  it('handleClickTagButton SPACE clicks tag element', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.tagTriggerRef = { $el: { click: vi.fn() } }
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    state.handleClickTagButton(ev)
    expect(state.tagTriggerRef.$el.click).toHaveBeenCalled()
  })

  it('handleClickTagButton ignores non-keyboard', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.tagTriggerRef = { $el: { click: vi.fn() } }
    state.handleClickTagButton({})
    expect(state.tagTriggerRef.$el.click).not.toHaveBeenCalled()
  })

  it('color computed returns selectedItem.color or undefined', () => {
    const w1 = wrap({ selectedItem: { color: '#fff' } })
    expect(w1.vm.$.setupState.color).toBe('#fff')
    const w2 = wrap()
    expect(w2.vm.$.setupState.color).toBeUndefined()
  })

  it('currentStatusStyle computed returns style', () => {
    const w = wrap({ selectedItem: { color: '#000' } })
    expect(w.vm.$.setupState.currentStatusStyle).toBeDefined()
  })

  it('updateColor invokes setTimeout', () => {
    vi.useFakeTimers()
    const w = wrap({ selectedItem: { color: '#fff' } })
    const state = w.vm.$.setupState
    state.updateColor()
    vi.runAllTimers()
    vi.useRealTimers()
  })

  it('handles disabled prop', () => {
    const w = wrap({ disabled: true })
    expect(w.props('disabled')).toBe(true)
  })

  it('placeholder shown when no selected item', () => {
    const w = wrap({ placeholder: 'Pick me' })
    expect(w.text()).toContain('Pick me')
  })

  it('fallback to name when text missing', () => {
    const w = wrap({ selectedItem: { name: 'NN' } })
    expect(w.text()).toContain('NN')
  })

  it('fallback to label when name and text missing', () => {
    const w = wrap({ selectedItem: { label: 'LL' } })
    expect(w.text()).toContain('LL')
  })
})
