import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('../../constants/index', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    FLOATING_BUTTON: { margin: 20, size: 56 },
  }
})

import FloatingButton from '../FloatingButton.vue'

describe('FloatingButton', () => {
  function mountCmp(props = {}, aiChatOverrides = {}) {
    const aiChat = createMockAiChat(aiChatOverrides)
    return mount(FloatingButton, {
      props,
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: aiChat,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows pulse by default when not open', () => {
    const wrapper = mountCmp({ showPulse: true }, { isOpen: ref(false) })
    expect(wrapper.find('.floating-button-pulse').exists()).toBe(true)
  })

  it('hides pulse when isOpen is true', () => {
    const wrapper = mountCmp({ showPulse: true }, { isOpen: ref(true) })
    expect(wrapper.find('.floating-button-pulse').exists()).toBe(false)
  })

  it('does not show badge when unreadCount is 0', () => {
    const wrapper = mountCmp({ unreadCount: 0 })
    expect(wrapper.text()).not.toContain('99+')
  })

  it('shows badge with unread count', () => {
    const wrapper = mountCmp({ unreadCount: 5 })
    expect(wrapper.text()).toContain('5')
  })

  it('shows 99+ when unread count exceeds 99', () => {
    const wrapper = mountCmp({ unreadCount: 150 })
    expect(wrapper.text()).toContain('99+')
  })

  it('tracks hover state', async () => {
    const wrapper = mountCmp()
    const button = wrapper.find('div[class*="fixed"]')
    await button.trigger('mouseenter')
    expect(wrapper.find('.blink').exists()).toBe(true)
    await button.trigger('mouseleave')
    expect(wrapper.find('.blink').exists()).toBe(false)
  })

  it('calls toggle on click when no drag', async () => {
    const toggleFn = vi.fn()
    const wrapper = mountCmp({}, { toggle: toggleFn })
    const button = wrapper.find('div[class*="fixed"]')
    await button.trigger('click')
    expect(toggleFn).toHaveBeenCalled()
  })

  it('buttonStyle returns right/bottom when position is null', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    expect(state.buttonStyle).toMatchObject({ right: '20px', bottom: '20px' })
  })

  it('buttonStyle returns left/top when position is set', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.currentPosition = { x: 100, y: 200 }
    await wrapper.vm.$nextTick()
    expect(state.buttonStyle).toMatchObject({
      left: '100px',
      top: '200px',
      right: 'auto',
      bottom: 'auto',
    })
  })

  it('startDrag sets isDragging and records dragStart', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.buttonRef = { getBoundingClientRect: () => ({ left: 10, top: 20 }) }
    const event = { button: 0, clientX: 50, clientY: 80, touches: undefined }
    state.startDrag(event)
    expect(state.isDragging).toBe(true)
    expect(state.dragStart).toMatchObject({ x: 40, y: 60 })
  })

  it('startDrag ignores non-left button clicks', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    const event = { button: 2, touches: undefined, clientX: 0, clientY: 0 }
    state.startDrag(event)
    expect(state.isDragging).toBe(false)
  })

  it('stopDrag resets isDragging', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.isDragging = true
    state.stopDrag()
    expect(state.isDragging).toBe(false)
  })

  it('handleClick does not call toggle when hasMoved is true', async () => {
    const toggleFn = vi.fn()
    const wrapper = mountCmp({}, { toggle: toggleFn })
    const state = wrapper.vm.$.setupState
    state.hasMoved = true
    const button = wrapper.find('div[class*="fixed"]')
    await button.trigger('click')
    expect(toggleFn).not.toHaveBeenCalled()
  })

  it('onDrag updates currentPosition within window bounds', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.isDragging = true
    state.dragStart = { x: 10, y: 10 }
    const event = { preventDefault: vi.fn(), clientX: 200, clientY: 300, touches: undefined }
    state.onDrag(event)
    expect(state.currentPosition.x).toBe(200 - 10)
    expect(state.currentPosition.y).toBe(300 - 10)
  })

  it('onDrag does nothing when not dragging', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.isDragging = false
    const event = { preventDefault: vi.fn(), clientX: 200, clientY: 300, touches: undefined }
    state.onDrag(event)
    expect(state.currentPosition).toEqual({ x: null, y: null })
  })

  it('onDrag sets hasMoved true when movement exceeds threshold', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.isDragging = true
    state.hasMoved = false
    state.currentPosition = { x: 0, y: 0 }
    state.dragStart = { x: 0, y: 0 }
    const event = { preventDefault: vi.fn(), clientX: 100, clientY: 100, touches: undefined }
    state.onDrag(event)
    expect(state.hasMoved).toBe(true)
  })

  it('removes event listeners on unmount', () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = mountCmp()
    wrapper.unmount()
    expect(removeSpy).toHaveBeenCalledWith('mousemove', expect.any(Function))
    expect(removeSpy).toHaveBeenCalledWith('mouseup', expect.any(Function))
    removeSpy.mockRestore()
  })
})
