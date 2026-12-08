import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ color: '#fff', backgroundColor: '#000' })),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light' } }),
}))

import DropdownTrigger from '@components/DropdownTrigger.vue'

describe('DropdownTrigger', () => {
  const toggle = vi.fn()
  const defaultProps = { toggle, selectedItem: undefined }

  const wrap = (props = {}) =>
    mount(DropdownTrigger, {
      props: { ...defaultProps, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders MTag by default (no asInput/textOnly/coloredText/asTag)', () => {
    const w = wrap({ selectedItem: { text: 'Option A' } })
    expect(w.text()).toContain('Option A')
  })

  it('shows placeholder when no selectedItem', () => {
    const w = wrap({ placeholder: 'Select...' })
    expect(w.text()).toContain('Select...')
  })

  it('renders textOnly mode with truncate-text class', () => {
    const w = wrap({ textOnly: true, selectedItem: { name: 'TextMode' } })
    expect(w.find('.truncate-text').exists()).toBe(true)
    expect(w.text()).toContain('TextMode')
  })

  it('renders coloredText mode with color style', () => {
    const w = wrap({ coloredText: true, selectedItem: { text: 'Colored', color: '#ff0000' } })
    const span = w.find('.truncate-text')
    expect(span.exists()).toBe(true)
    expect(span.attributes('style')).toContain('rgb(255, 0, 0)')
  })

  it('renders asTag mode', () => {
    const w = wrap({ asTag: true, selectedItem: { text: 'Tagged' } })
    expect(w.text()).toContain('Tagged')
  })

  it('renders asInput mode with MInput', () => {
    const w = wrap({ asInput: true, selectedItem: { label: 'InputMode' } })
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('shows selectedItem.text over name and label', () => {
    const w = wrap({ selectedItem: { text: 'First', name: 'Second', label: 'Third' } })
    expect(w.text()).toContain('First')
  })

  it('falls back to selectedItem.name when text is missing', () => {
    const w = wrap({ selectedItem: { name: 'NameVal', label: 'LabelVal' } })
    expect(w.text()).toContain('NameVal')
  })

  it('falls back to selectedItem.label when text and name are missing', () => {
    const w = wrap({ selectedItem: { label: 'LabelOnly' } })
    expect(w.text()).toContain('LabelOnly')
  })

  it('applies disabled class when disabled', () => {
    const w = wrap({ disabled: true })
    expect(w.html()).toContain('disabled')
  })

  it('color computed returns selectedItem.color', () => {
    const w = wrap({ selectedItem: { color: '#ff0' } })
    expect(w.vm.$.setupState.color).toBe('#ff0')
  })

  it('color computed undefined without selectedItem', () => {
    const w = wrap()
    expect(w.vm.$.setupState.color).toBeUndefined()
  })

  it('currentStatusStyle computed returns style object', () => {
    const w = wrap({ selectedItem: { color: '#000' } })
    expect(w.vm.$.setupState.currentStatusStyle).toBeDefined()
  })

  it('handleMouseEnter sets isHovering and isActiveHover', () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'X' } })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    expect(state.isHovering).toBe(true)
    expect(state.isActiveHover).toBe(true)
  })

  it('handleMouseEnter without selectedItem keeps active hover false', () => {
    const w = wrap({ asInput: true })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    expect(state.isHovering).toBe(true)
    expect(state.isActiveHover).toBe(false)
  })

  it('handleMouseLeave resets hovers', () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'X' } })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    state.handleMouseLeave()
    expect(state.isHovering).toBe(false)
    expect(state.isActiveHover).toBe(false)
  })

  it('handleFocus calls target.click when focusEventBrodcast and !isHovering', () => {
    const w = wrap({ asInput: true, focusEventBrodcast: true })
    const state = w.vm.$.setupState
    const target = { click: vi.fn() }
    state.handleFocus({ preventDefault: vi.fn(), target })
    expect(target.click).toHaveBeenCalled()
  })

  it('handleFocus skips click when isHovering', () => {
    const w = wrap({ asInput: true, focusEventBrodcast: true, selectedItem: { text: 'X' } })
    const state = w.vm.$.setupState
    state.handleMouseEnter()
    const target = { click: vi.fn() }
    state.handleFocus({ preventDefault: vi.fn(), target })
    expect(target.click).not.toHaveBeenCalled()
  })

  it('handleKeyDown SPACE clicks inputBox', () => {
    const w = wrap({ asInput: true })
    const state = w.vm.$.setupState
    state.inputBox = { $el: { click: vi.fn() } }
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    state.handleKeyDown(ev)
    expect(state.inputBox.$el.click).toHaveBeenCalled()
  })

  it('handleClickTagButton SPACE clicks tagTriggerRef', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.tagTriggerRef = { $el: { click: vi.fn() } }
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    state.handleClickTagButton(ev)
    expect(state.tagTriggerRef.$el.click).toHaveBeenCalled()
  })

  it('updateColor invokes setTimeout without error', () => {
    vi.useFakeTimers()
    const w = wrap({ selectedItem: { color: '#000' } })
    w.vm.$.setupState.updateColor()
    vi.runAllTimers()
    vi.useRealTimers()
  })

  it('clicks tag in default branch invokes toggle', async () => {
    const w = wrap({ selectedItem: { text: 'X' } })
    await w.findComponent({ name: 'MTag' }).trigger('click')
    expect(toggle).toHaveBeenCalled()
  })

  it('emits click on inner div in asInput mode', async () => {
    const w = wrap({ asInput: true, selectedItem: { text: 'X' } })
    await w.find('div').trigger('click')
    expect(w.emitted('click')).toBeTruthy()
  })

  it('applies default maxWidth of 180px on the pill trigger', () => {
    const w = wrap({ selectedItem: { text: 'Option A' } })
    expect(w.findComponent({ name: 'MTag' }).attributes('style')).toContain('max-width: 180px')
  })

  it('applies custom maxWidth when provided (prevents truncation)', () => {
    const w = wrap({ selectedItem: { text: 'Option A' }, maxWidth: '100%' })
    expect(w.findComponent({ name: 'MTag' }).attributes('style')).toContain('max-width: 100%')
  })

  describe('allowClear suffix icon (asInput mode)', () => {
    // The global MInput stub only renders the default slot; the clear icon lives
    // in the #suffix slot, so it needs a stub that renders named slots.
    const MInputWithSlots = {
      name: 'MInput',
      template: '<div class="stub-MInput"><slot name="prefix" /><slot name="suffix" /></div>',
    }

    // MIcon is stubbed without prop declarations, so `name` lands in attrs.
    const hasIcon = (w, name) =>
      w.findAllComponents({ name: 'MIcon' }).some((i) => i.attributes('name') === name)
    const hasClearIcon = (w) => hasIcon(w, 'times-circle')

    const wrapInput = (props = {}) =>
      mount(DropdownTrigger, {
        props: { ...defaultProps, asInput: true, allowClear: true, ...props },
        global: { stubs: { MInput: MInputWithSlots } },
      })

    const hoverWrap = async (props = {}) => {
      const w = wrapInput(props)
      await w.find('div').trigger('mouseenter')
      return w
    }

    it('shows clear icon when hovering a trigger that has a selection', async () => {
      expect(hasClearIcon(await hoverWrap({ selectedItem: { text: 'X' } }))).toBe(true)
    })

    it('does not show clear icon while hovering with no selection', async () => {
      expect(hasClearIcon(await hoverWrap())).toBe(false)
    })

    it('does not show clear icon when allowClear is false', async () => {
      expect(
        hasClearIcon(await hoverWrap({ allowClear: false, selectedItem: { text: 'X' } }))
      ).toBe(false)
    })

    it('does not show clear icon when disabled', async () => {
      expect(hasClearIcon(await hoverWrap({ disabled: true, selectedItem: { text: 'X' } }))).toBe(
        false
      )
    })

    it('hides clear icon once the selection is cleared while still hovering', async () => {
      const w = await hoverWrap({ selectedItem: { text: 'X' } })
      expect(hasClearIcon(w)).toBe(true)
      await w.setProps({ selectedItem: undefined })
      expect(hasClearIcon(w)).toBe(false)
    })

    it('emits reset when the clear icon is clicked', async () => {
      const w = await hoverWrap({ selectedItem: { text: 'X' } })
      const icon = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.attributes('name') === 'times-circle')
      await icon.trigger('click')
      expect(w.emitted('reset')).toBeTruthy()
      expect(w.emitted('reset')[0]).toEqual([undefined])
    })

    it('falls back to the chevron suffix when the clear icon is not shown', () => {
      const w = wrapInput({ selectedItem: { text: 'X' } })
      expect(hasIcon(w, 'chevron-down')).toBe(true)
    })
  })
})
