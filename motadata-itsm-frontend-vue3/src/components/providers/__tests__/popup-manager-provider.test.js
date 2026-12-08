import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { inject, defineComponent } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('@src/utils/focus', () => ({
  findFirstFocusableElement: vi.fn(() => null),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { ESCAPE: 'Escape', SPACE: ' ' },
}))

import PopupManagerProvider from '../popup-manager-provider.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

const mountComp = (slots = {}) =>
  mount(PopupManagerProvider, {
    slots,
    global: { plugins: [router] },
  })

describe('PopupManagerProvider', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountComp({ default: '<div class="child">child</div>' })
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('provides popupContext to children', () => {
    let injected
    const Child = defineComponent({
      setup() { injected = inject('popupContext') },
      template: '<div />',
    })
    mountComp({ default: Child })
    expect(injected).toBeDefined()
    expect(typeof injected.popupManagerData).toBeDefined()
  })

  it('popupManagerData initializes as empty array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.popupManagerData).toHaveLength(0)
  })

  it('additionalMethods initializes as empty array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.additionalMethods).toHaveLength(0)
  })

  it('findFunctionKey returns null for unknown key', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.findFunctionKey('nonexistent')
    expect(result).toBeNull()
  })

  it('findFunctionKey returns matching item when found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const fn = vi.fn()
    state.additionalMethods = [{ destroySearchPopover: fn }]
    const result = state.findFunctionKey('destroySearchPopover')
    expect(result).toBeTruthy()
  })

  it('callAdditionalFunctions calls found function', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const fn = vi.fn()
    state.additionalMethods = [{ myFn: fn }]
    state.callAdditionalFunctions('myFn')
    expect(fn).toHaveBeenCalled()
  })

  it('callAdditionalFunctions does nothing when key not found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.callAdditionalFunctions('missingKey')).not.toThrow()
  })

  it('adds keydown event listener on mount', () => {
    const addSpy = vi.spyOn(document, 'addEventListener')
    mountComp()
    expect(addSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
    addSpy.mockRestore()
  })

  it('removes keydown event listener on unmount', () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = mountComp()
    wrapper.unmount()
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
    removeSpy.mockRestore()
  })

  it('handleKeyDown does nothing when no popups open', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.popupManagerData = []
    const event = new KeyboardEvent('keydown', { key: 'Escape' })
    vi.spyOn(event, 'preventDefault').mockImplementation(() => {})
    vi.spyOn(event, 'stopPropagation').mockImplementation(() => {})
    expect(() => state.handleKeyDown(event)).not.toThrow()
  })

  it('handleKeyDown calls close function for last popup on Escape', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const closeFn = vi.fn()
    state.popupManagerData = [{ 'dropdown-1': closeFn }]
    const event = new KeyboardEvent('keydown', { key: 'Escape' })
    vi.spyOn(event, 'preventDefault').mockImplementation(() => {})
    vi.spyOn(event, 'stopPropagation').mockImplementation(() => {})
    state.handleKeyDown(event)
    expect(closeFn).toHaveBeenCalled()
  })
})
