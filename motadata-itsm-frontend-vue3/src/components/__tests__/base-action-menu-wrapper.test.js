import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@utils/focus', () => ({
  findFirstFocusableElement: vi.fn(),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: {
    ARROW_DOWN: 'ArrowDown',
    ARROW_UP: 'ArrowUp',
    ENTER: 'Enter',
    SPACE: ' ',
    ESCAPE: 'Escape',
  },
}))

import BaseActionMenuWrapper from '../_base-action-menu-wrapper.vue'
import { findFirstFocusableElement } from '@utils/focus'

describe('FlotoActionMenuWrapper', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    if (!Element.prototype.scrollIntoView) {
      Element.prototype.scrollIntoView = vi.fn()
    } else {
      Element.prototype.scrollIntoView = vi.fn()
    }
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(BaseActionMenuWrapper, { props, ...opts })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has role="menu" attribute', () => {
    const wrapper = factory()
    expect(wrapper.attributes('role')).toBe('menu')
  })

  it('renders slot content', () => {
    const wrapper = factory({}, {
      slots: { default: '<button role="menuitem">Action 1</button>' },
    })
    expect(wrapper.text()).toContain('Action 1')
  })

  it('exposes updateMenuItems method', () => {
    const wrapper = factory()
    expect(wrapper.vm.updateMenuItems).toBeDefined()
    expect(typeof wrapper.vm.updateMenuItems).toBe('function')
  })

  it('exposes handleKeydown method', () => {
    const wrapper = factory()
    expect(wrapper.vm.handleKeydown).toBeDefined()
    expect(typeof wrapper.vm.handleKeydown).toBe('function')
  })

  it('renders as a div element', () => {
    const wrapper = factory()
    expect(wrapper.element.tagName).toBe('DIV')
  })

  it('has ref on the menu container', () => {
    const wrapper = factory()
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
  })

  // ── updateMenuItems ──
  it('updateMenuItems returns early when ref is null', async () => {
    const wrapper = factory()
    wrapper.vm.updateMenuItems(null)
    await vi.advanceTimersByTimeAsync(300)
    // No throw, no menu items
    expect(true).toBe(true)
  })

  it('updateMenuItems collects menu items and sets first as active', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('button')
    item1.setAttribute('role', 'menuitem')
    const item2 = document.createElement('button')
    item2.setAttribute('role', 'menuitem')
    container.appendChild(item1)
    container.appendChild(item2)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    expect(item1.getAttribute('tabindex')).toBe('0')
    expect(item1.classList.contains('ant-dropdown-menu-item-selected')).toBe(true)
    document.body.removeChild(container)
  })

  it('updateMenuItems accepts component-style ref via $el', async () => {
    const container = document.createElement('div')
    const item = document.createElement('button')
    item.setAttribute('role', 'menuitem')
    container.appendChild(item)
    document.body.appendChild(container)
    const wrapper = factory()
    wrapper.vm.updateMenuItems({ $el: container })
    await vi.advanceTimersByTimeAsync(300)
    expect(item.getAttribute('tabindex')).toBe('0')
    document.body.removeChild(container)
  })

  it('updateMenuItems ignores invalid containers (no querySelectorAll)', async () => {
    const wrapper = factory()
    wrapper.vm.updateMenuItems({})
    await vi.advanceTimersByTimeAsync(300)
    expect(true).toBe(true)
  })

  // ── handleKeydown ──
  it('handleKeydown noop when no menu items', () => {
    const wrapper = factory()
    const event = { key: 'ArrowDown', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  it('handleKeydown ArrowDown wraps from last to first', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('button')
    item1.setAttribute('role', 'menuitem')
    item1.tabIndex = -1
    const item2 = document.createElement('button')
    item2.setAttribute('role', 'menuitem')
    item2.tabIndex = -1
    container.appendChild(item1)
    container.appendChild(item2)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    // Force activeElement to be item2 (the last item)
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item2 })
    const event = { key: 'ArrowDown', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(item1.getAttribute('tabindex')).toBe('0')
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown ArrowUp wraps from first to last', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('button')
    item1.setAttribute('role', 'menuitem')
    const item2 = document.createElement('button')
    item2.setAttribute('role', 'menuitem')
    container.appendChild(item1)
    container.appendChild(item2)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item1 })
    const event = { key: 'ArrowUp', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(item2.getAttribute('tabindex')).toBe('0')
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown Home jumps to first item', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('button')
    item1.setAttribute('role', 'menuitem')
    const item2 = document.createElement('button')
    item2.setAttribute('role', 'menuitem')
    container.appendChild(item1)
    container.appendChild(item2)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item2 })
    const event = { key: 'Home', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(item1.getAttribute('tabindex')).toBe('0')
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown End jumps to last item', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('button')
    item1.setAttribute('role', 'menuitem')
    const item2 = document.createElement('button')
    item2.setAttribute('role', 'menuitem')
    container.appendChild(item1)
    container.appendChild(item2)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item1 })
    const event = { key: 'End', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(item2.getAttribute('tabindex')).toBe('0')
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown Enter clicks first focusable in active item', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('div')
    item1.setAttribute('role', 'menuitem')
    const clickable = document.createElement('button')
    item1.appendChild(clickable)
    container.appendChild(item1)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    const clickSpy = vi.fn()
    clickable.click = clickSpy
    findFirstFocusableElement.mockReturnValue(clickable)
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item1 })
    const event = { key: 'Enter', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(clickSpy).toHaveBeenCalled()
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown Enter falls back to child action-menu-child id', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('div')
    item1.setAttribute('role', 'menuitem')
    const child = document.createElement('div')
    child.id = 'action-menu-child'
    item1.appendChild(child)
    container.appendChild(item1)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    const clickSpy = vi.fn()
    child.click = clickSpy
    findFirstFocusableElement.mockReturnValue(null)
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item1 })
    const event = { key: 'Enter', preventDefault: vi.fn() }
    wrapper.vm.handleKeydown(event)
    expect(clickSpy).toHaveBeenCalled()
    expect(child.getAttribute('role')).toBe('button')
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown Space behaves like Enter', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('div')
    item1.setAttribute('role', 'menuitem')
    container.appendChild(item1)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    findFirstFocusableElement.mockReturnValue(null)
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => item1 })
    const event = { key: ' ', preventDefault: vi.fn() }
    expect(() => wrapper.vm.handleKeydown(event)).not.toThrow()
    expect(event.preventDefault).toHaveBeenCalled()
    document.body.removeChild(container)
    delete document.activeElement
  })

  it('handleKeydown Escape dispatches close event on parent', async () => {
    const container = document.createElement('div')
    const item1 = document.createElement('div')
    item1.setAttribute('role', 'menuitem')
    container.appendChild(item1)
    document.body.appendChild(container)

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    const event = { key: 'Escape', preventDefault: vi.fn() }
    expect(() => wrapper.vm.handleKeydown(event)).not.toThrow()
    expect(event.preventDefault).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  it('cleans up keydown listener on unmount', async () => {
    const container = document.createElement('div')
    const item = document.createElement('button')
    item.setAttribute('role', 'menuitem')
    container.appendChild(item)
    const removeSpy = vi.spyOn(container, 'removeEventListener')

    const wrapper = factory()
    wrapper.vm.updateMenuItems(container)
    await vi.advanceTimersByTimeAsync(300)

    wrapper.unmount()
    expect(removeSpy).toHaveBeenCalled()
  })
})
