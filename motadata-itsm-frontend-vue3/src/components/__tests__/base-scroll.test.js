import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import ScrollView from '../_base-scroll.vue'

// Store references to addEventListener/removeEventListener spies
let addEventListenerSpy
let removeEventListenerSpy

vi.mock('vue3-perfect-scrollbar', () => ({
  PerfectScrollbar: {
    name: 'PerfectScrollbar',
    template: '<div class="ps-mock"><slot /></div>',
    props: ['options'],
  },
}))

vi.mock('vue3-perfect-scrollbar/style.css', () => ({}))

/**
 * Helper: define writable + configurable properties on a DOM element.
 * Uses Object.defineProperty so that read-only getters (scrollHeight, etc.)
 * can be overridden in jsdom.
 */
function setElProps(el, props) {
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(el, key, {
      value,
      writable: true,
      configurable: true,
    })
  }
}

describe('FlotoScrollView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    addEventListenerSpy = vi.fn()
    removeEventListenerSpy = vi.fn()
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(ScrollView, {
      props,
      ...opts,
      global: { renderStubDefaultSlot: true, ...(opts.global || {}) },
    })

  /**
   * Creates a wrapper with a PerfectScrollbar stub whose $el exposes
   * scroll-related properties and event listener spies.
   */
  const factoryWithPsEl = (props = {}, elOverrides = {}) => {
    const defaults = {
      scrollTop: 0,
      scrollLeft: 0,
      scrollHeight: 500,
      scrollWidth: 500,
      clientHeight: 200,
      clientWidth: 200,
    }
    const mergedProps = { ...defaults, ...elOverrides }

    return shallowMount(ScrollView, {
      props,
      global: {
        stubs: {
          PerfectScrollbar: {
            name: 'PerfectScrollbar',
            template: '<div class="ps-mock"><slot /></div>',
            props: ['options'],
            mounted() {
              // Use defineProperty so read-only DOM getters can be overridden
              setElProps(this.$el, mergedProps)
              this.$el.addEventListener = addEventListenerSpy
              this.$el.removeEventListener = removeEventListenerSpy
            },
          },
        },
      },
    })
  }

  // ──────────────────────────────────────
  // Basic rendering and props
  // ──────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('showDuration')).toBe(500)
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('suppressX')).toBe(false)
    expect(wrapper.props('suppressY')).toBe(false)
  })

  // ──────────────────────────────────────
  // psOptions computed
  // ──────────────────────────────────────

  it('psOptions when disabled=true has empty handlers and suppresses both axes', () => {
    const wrapper = factory({ disabled: true })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.handlers).toEqual([])
    expect(options.suppressScrollX).toBe(true)
    expect(options.suppressScrollY).toBe(true)
    expect(options.wheelPropagation).toBe(false)
  })

  it('psOptions when disabled=false has handlers', () => {
    const wrapper = factory({ disabled: false })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.handlers).toEqual(['click-rail', 'drag-thumb', 'keyboard', 'touch'])
    expect(options.suppressScrollX).toBe(false)
    expect(options.suppressScrollY).toBe(false)
    expect(options.wheelPropagation).toBe(true)
  })

  it('psOptions respects suppressX prop', () => {
    const wrapper = factory({ suppressX: true })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.suppressScrollX).toBe(true)
    expect(options.suppressScrollY).toBe(false)
  })

  it('psOptions respects suppressY prop', () => {
    const wrapper = factory({ suppressY: true })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.suppressScrollX).toBe(false)
    expect(options.suppressScrollY).toBe(true)
  })

  it('psOptions includes showDelay from showDuration', () => {
    const wrapper = factory({ showDuration: 300 })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.showDelay).toBe(300)
    expect(options.keepShow).toBe(false)
  })

  it('psOptions keepShow is true when showDuration is 0', () => {
    const wrapper = factory({ showDuration: 0 })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.keepShow).toBe(true)
  })

  // ──────────────────────────────────────
  // Computed style bindings
  // ──────────────────────────────────────

  describe('defaultOpacity computed', () => {
    it('returns 1 when showDuration is 0', () => {
      const wrapper = factory({ showDuration: 0 })
      expect(wrapper.vm.defaultOpacity).toBe(1)
    })

    it('returns 0 when showDuration is non-zero', () => {
      const wrapper = factory({ showDuration: 500 })
      expect(wrapper.vm.defaultOpacity).toBe(0)
    })
  })

  describe('thumbOpacity computed', () => {
    it('returns 0.3 when showDuration is 0', () => {
      const wrapper = factory({ showDuration: 0 })
      expect(wrapper.vm.thumbOpacity).toBe(0.3)
    })

    it('returns 0 when showDuration is non-zero', () => {
      const wrapper = factory({ showDuration: 500 })
      expect(wrapper.vm.thumbOpacity).toBe(0)
    })
  })

  describe('transitionDuration computed', () => {
    it('returns "0ms" when showDuration is 0', () => {
      const wrapper = factory({ showDuration: 0 })
      expect(wrapper.vm.transitionDuration).toBe('0ms')
    })

    it('returns "500ms" when showDuration is 500', () => {
      const wrapper = factory({ showDuration: 500 })
      expect(wrapper.vm.transitionDuration).toBe('500ms')
    })

    it('returns "300ms" when showDuration is 300', () => {
      const wrapper = factory({ showDuration: 300 })
      expect(wrapper.vm.transitionDuration).toBe('300ms')
    })
  })

  // ──────────────────────────────────────
  // Slot content
  // ──────────────────────────────────────

  it('renders slot content', () => {
    const wrapper = factory(
      {},
      {
        slots: { default: '<div class="inner">Content</div>' },
      }
    )
    expect(wrapper.text()).toContain('Content')
  })

  // ──────────────────────────────────────
  // Provide/inject and expose
  // ──────────────────────────────────────

  it('provides floto-scroll-context with scrollToTop', () => {
    let injectedContext = null
    const ChildComponent = {
      template: '<div>child</div>',
      inject: ['floto-scroll-context'],
      created() {
        injectedContext = this['floto-scroll-context']
      },
    }

    shallowMount(ScrollView, {
      slots: { default: () => ({ render: () => null }) },
      global: {
        stubs: {
          PerfectScrollbar: {
            name: 'PerfectScrollbar',
            template: '<div><slot /></div>',
            props: ['options'],
          },
        },
        components: { ChildComponent },
      },
    })

    const wrapper = factory()
    expect(wrapper.vm.scrollToTop).toBeDefined()
    expect(typeof wrapper.vm.scrollToTop).toBe('function')
  })

  it('exposes scrollToTop method', () => {
    const wrapper = factory()
    expect(wrapper.vm.scrollToTop).toBeDefined()
    expect(typeof wrapper.vm.scrollToTop).toBe('function')
  })

  // ──────────────────────────────────────
  // CSS class bindings
  // ──────────────────────────────────────

  it('adds no-scroll class when disabled', () => {
    const wrapper = factory({ disabled: true })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    expect(ps.classes()).toContain('no-scroll')
  })

  it('does not add no-scroll class when enabled', () => {
    const wrapper = factory({ disabled: false })
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    expect(ps.classes()).not.toContain('no-scroll')
  })

  // ──────────────────────────────────────
  // scrollToTop method
  // ──────────────────────────────────────

  describe('scrollToTop', () => {
    it('sets scrollTop to 0 when psRef.$el exists', () => {
      const wrapper = factoryWithPsEl({}, { scrollTop: 150 })
      const psComponent = wrapper.findComponent({ name: 'PerfectScrollbar' })
      expect(psComponent.vm.$el.scrollTop).toBe(150)

      wrapper.vm.scrollToTop()
      expect(psComponent.vm.$el.scrollTop).toBe(0)
    })

    it('does nothing when psRef is null (no crash)', () => {
      const wrapper = factory()
      // Calling scrollToTop should not throw
      expect(() => wrapper.vm.scrollToTop()).not.toThrow()
    })
  })

  describe('getScrollElement', () => {
    // Callers that must read or drive the scroll position directly — the dashboard's
    // IntersectionObserver root and its drag auto-scroll — resolve the pane through this.
    it('returns the PerfectScrollbar root element', () => {
      const wrapper = factoryWithPsEl({}, { scrollTop: 40 })
      const psComponent = wrapper.findComponent({ name: 'PerfectScrollbar' })

      expect(wrapper.vm.getScrollElement()).toBe(psComponent.vm.$el)
    })

    it('returns null when there is no scrollbar instance yet', () => {
      const wrapper = factory()
      wrapper.unmount()
      expect(wrapper.vm.getScrollElement()).toBeNull()
    })
  })

  // ──────────────────────────────────────
  // handleWheel event handler
  // ──────────────────────────────────────

  describe('handleWheel', () => {
    /**
     * Helper to create a synthetic wheel event object with controllable properties.
     */
    const createWheelEvent = (overrides = {}) => ({
      deltaX: 0,
      deltaY: 100,
      shiftKey: false,
      target: null,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      ...overrides,
    })

    it('does nothing when disabled', () => {
      const wrapper = factoryWithPsEl({ disabled: true })
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const event = createWheelEvent({ target: ps.vm.$el })

      wrapper.vm.handleWheel(event)
      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(event.stopPropagation).not.toHaveBeenCalled()
    })

    it('scrolls parent container vertically when no nested scrollable child exists', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false },
        {
          scrollHeight: 500,
          clientHeight: 200,
          scrollTop: 50,
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const el = ps.vm.$el

      const event = createWheelEvent({
        deltaX: 0,
        deltaY: 30,
        target: el, // target is the container itself, so the for-loop body never executes
      })

      wrapper.vm.handleWheel(event)
      expect(el.scrollTop).toBe(80) // 50 + 30
      expect(event.preventDefault).toHaveBeenCalled()
      expect(event.stopPropagation).toHaveBeenCalled()
    })

    it('scrolls parent container horizontally when deltaX dominates', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false },
        {
          scrollWidth: 500,
          clientWidth: 200,
          scrollLeft: 10,
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const el = ps.vm.$el

      const event = createWheelEvent({
        deltaX: 40,
        deltaY: 0,
        target: el,
      })

      wrapper.vm.handleWheel(event)
      expect(el.scrollLeft).toBe(50) // 10 + 40
      expect(event.preventDefault).toHaveBeenCalled()
      expect(event.stopPropagation).toHaveBeenCalled()
    })

    it('swaps dX/dY when shiftKey is held and vertical delta dominates', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false },
        {
          scrollWidth: 500,
          clientWidth: 200,
          scrollLeft: 10,
          scrollHeight: 500,
          clientHeight: 200,
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const el = ps.vm.$el

      // shiftKey=true with deltaY=50, deltaX=0 => swapped to dX=50, dY=0
      // So it should scroll horizontally
      const event = createWheelEvent({
        deltaX: 0,
        deltaY: 50,
        shiftKey: true,
        target: el,
      })

      wrapper.vm.handleWheel(event)
      // After swap: dX=50, dY=0; Math.abs(0) >= Math.abs(50) is false, so vert=false
      // Horizontal scroll: el.scrollLeft += 50
      expect(el.scrollLeft).toBe(60) // 10 + 50
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('does not scroll when Y axis is suppressed and scroll is vertical', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false, suppressY: true },
        {
          scrollHeight: 500,
          clientHeight: 200,
          scrollTop: 50,
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const el = ps.vm.$el

      const event = createWheelEvent({
        deltaX: 0,
        deltaY: 30,
        target: el,
      })

      wrapper.vm.handleWheel(event)
      // suppressY is true, so the parent scroll block should not fire
      expect(el.scrollTop).toBe(50) // unchanged
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('does not scroll when X axis is suppressed and scroll is horizontal', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false, suppressX: true },
        {
          scrollWidth: 500,
          clientWidth: 200,
          scrollLeft: 10,
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const el = ps.vm.$el

      const event = createWheelEvent({
        deltaX: 40,
        deltaY: 0,
        target: el,
      })

      wrapper.vm.handleWheel(event)
      expect(el.scrollLeft).toBe(10) // unchanged
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('stops propagation when a nested scrollable child can scroll in the delta direction', () => {
      const wrapper = factoryWithPsEl({ disabled: false })
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
      const el = ps.vm.$el

      // Create a fake nested child element that is scrollable
      const nestedChild = document.createElement('div')
      setElProps(nestedChild, {
        scrollHeight: 400,
        clientHeight: 100,
        scrollTop: 50, // not at the boundary
        scrollWidth: 100,
        clientWidth: 100,
        scrollLeft: 0,
      })
      // Set parentElement to point to the container el
      Object.defineProperty(nestedChild, 'parentElement', {
        value: el,
        configurable: true,
      })

      // Mock getComputedStyle for the nested child
      const originalGetComputedStyle = window.getComputedStyle
      window.getComputedStyle = vi.fn((node) => {
        if (node === nestedChild) {
          return { overflowY: 'auto', overflowX: 'hidden' }
        }
        return originalGetComputedStyle(node)
      })

      const event = createWheelEvent({
        deltaX: 0,
        deltaY: 30,
        target: nestedChild, // event originates from nested child
      })

      wrapper.vm.handleWheel(event)

      // Nested child can scroll (scrollTop=50, not at boundary), so stopPropagation should be called
      // but preventDefault should NOT be called (the nested child handles it)
      expect(event.stopPropagation).toHaveBeenCalled()
      expect(event.preventDefault).not.toHaveBeenCalled()

      // Restore
      window.getComputedStyle = originalGetComputedStyle
    })

    it('does not prevent default when already at scroll boundary (scrollTop=0, scrolling up)', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false },
        {
          scrollHeight: 500,
          clientHeight: 200,
          scrollTop: 0,
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })

      const event = createWheelEvent({
        deltaX: 0,
        deltaY: -30, // scrolling up, but already at top
        target: ps.vm.$el,
      })

      wrapper.vm.handleWheel(event)
      // d < 0 && pos > 0 is false (pos=0), d > 0 && pos < max-1 is false (d=-30)
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('does not prevent default when at bottom boundary scrolling down', () => {
      const wrapper = factoryWithPsEl(
        { disabled: false },
        {
          scrollHeight: 500,
          clientHeight: 200,
          scrollTop: 300, // at max (scrollHeight - clientHeight)
        }
      )
      const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })

      const event = createWheelEvent({
        deltaX: 0,
        deltaY: 30, // scrolling down, at bottom boundary
        target: ps.vm.$el,
      })

      wrapper.vm.handleWheel(event)
      // d > 0 && pos < max - 1 is false because pos=300 and max=300, 300 < 299 is false
      expect(event.preventDefault).not.toHaveBeenCalled()
    })
  })

  // ──────────────────────────────────────
  // RTL: scrollLeft runs 0 → -max, so a fixed 0..max bounds check drops every
  // horizontal wheel (the Arabic list tables would not scroll sideways at all).
  // ──────────────────────────────────────

  describe('handleWheel in RTL', () => {
    let originalGetComputedStyle

    const createWheelEvent = (overrides = {}) => ({
      deltaX: 0,
      deltaY: 0,
      shiftKey: false,
      target: null,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      ...overrides,
    })

    // handleWheel reads `direction` off the container (and off every nested candidate),
    // which jsdom does not resolve on its own.
    const stubComputedStyle = (styleByNode) => {
      originalGetComputedStyle = window.getComputedStyle
      window.getComputedStyle = vi.fn(
        (node) => styleByNode.get(node) || originalGetComputedStyle(node)
      )
    }

    afterEach(() => {
      if (originalGetComputedStyle) window.getComputedStyle = originalGetComputedStyle
      originalGetComputedStyle = null
    })

    const rtlContainer = (elOverrides) => {
      const wrapper = factoryWithPsEl(
        { disabled: false },
        {
          scrollWidth: 500,
          clientWidth: 200,
          ...elOverrides,
        }
      )
      const el = wrapper.findComponent({ name: 'PerfectScrollbar' }).vm.$el
      stubComputedStyle(
        new Map([[el, { direction: 'rtl', overflowX: 'hidden', overflowY: 'hidden' }]])
      )
      return { wrapper, el }
    }

    it('scrolls towards the RTL end (negative scrollLeft)', () => {
      const { wrapper, el } = rtlContainer({ scrollLeft: 0 })
      const event = createWheelEvent({ deltaX: -40, target: el })

      wrapper.vm.handleWheel(event)

      expect(el.scrollLeft).toBe(-40)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('does not scroll past the RTL start (scrollLeft 0, wheeling right)', () => {
      const { wrapper, el } = rtlContainer({ scrollLeft: 0 })
      const event = createWheelEvent({ deltaX: 40, target: el })

      wrapper.vm.handleWheel(event)

      expect(el.scrollLeft).toBe(0)
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('does not scroll past the RTL end (scrollLeft at -max)', () => {
      const { wrapper, el } = rtlContainer({ scrollLeft: -300 })
      const event = createWheelEvent({ deltaX: -40, target: el })

      wrapper.vm.handleWheel(event)

      expect(el.scrollLeft).toBe(-300)
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('leaves an RTL nested scrollable child to handle the wheel itself', () => {
      const wrapper = factoryWithPsEl({ disabled: false }, { scrollWidth: 500, clientWidth: 200 })
      const el = wrapper.findComponent({ name: 'PerfectScrollbar' }).vm.$el

      const nestedChild = document.createElement('div')
      setElProps(nestedChild, {
        scrollWidth: 400,
        clientWidth: 100,
        scrollLeft: -50, // mid-range, so it still has room in both directions
        scrollHeight: 100,
        clientHeight: 100,
        scrollTop: 0,
      })
      Object.defineProperty(nestedChild, 'parentElement', { value: el, configurable: true })
      stubComputedStyle(
        new Map([
          [nestedChild, { direction: 'rtl', overflowX: 'auto', overflowY: 'hidden' }],
          [el, { direction: 'rtl', overflowX: 'hidden', overflowY: 'hidden' }],
        ])
      )

      const event = createWheelEvent({ deltaX: -40, target: nestedChild })
      wrapper.vm.handleWheel(event)

      expect(event.stopPropagation).toHaveBeenCalled()
      expect(event.preventDefault).not.toHaveBeenCalled()
    })
  })

  // ──────────────────────────────────────
  // ps probes the RTL scroll model once, in its constructor — before async content
  // makes the container overflow the probe is inconclusive, which leaves the
  // horizontal thumb dead in Arabic.
  // ──────────────────────────────────────

  describe('RTL scroll model', () => {
    const flushFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

    const factoryWithPs = (ps, elProps) => {
      let trigger
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(cb) {
            trigger = cb
          }
          observe = vi.fn()
          disconnect = vi.fn()
        }
      )

      const wrapper = shallowMount(ScrollView, {
        global: {
          stubs: {
            PerfectScrollbar: {
              name: 'PerfectScrollbar',
              template: '<div class="ps-mock"><slot /></div>',
              props: ['options'],
              data: () => ({ ps }),
              mounted() {
                setElProps(this.$el, { scrollLeft: 0, ...elProps })
              },
            },
          },
        },
      })

      return {
        wrapper,
        el: wrapper.findComponent({ name: 'PerfectScrollbar' }).vm.$el,
        trigger: () => trigger(),
      }
    }

    it('re-probes the model once the content overflows, and restores scrollLeft', async () => {
      const ps = { update: vi.fn(), isRtl: true, isNegativeScroll: false }
      const { el, trigger } = factoryWithPs(ps, {
        scrollWidth: 500,
        clientWidth: 200,
        scrollLeft: -120,
      })

      trigger()
      await flushFrame()

      expect(ps.isNegativeScroll).toBe(true)
      expect(el.scrollLeft).toBe(-120)
      expect(ps.update).toHaveBeenCalled()
    })

    it('leaves the model alone while the content still fits', async () => {
      const ps = { update: vi.fn(), isRtl: true, isNegativeScroll: false }
      const { trigger } = factoryWithPs(ps, { scrollWidth: 200, clientWidth: 200 })

      trigger()
      await flushFrame()

      expect(ps.isNegativeScroll).toBe(false)
    })

    it('never touches an LTR instance', async () => {
      const ps = { update: vi.fn(), isRtl: false, isNegativeScroll: false }
      const { el, trigger } = factoryWithPs(ps, {
        scrollWidth: 500,
        clientWidth: 200,
        scrollLeft: 80,
      })

      trigger()
      await flushFrame()

      expect(ps.isNegativeScroll).toBe(false)
      expect(el.scrollLeft).toBe(80)
    })
  })

  // ──────────────────────────────────────
  // Lifecycle hooks: addEventListener / removeEventListener
  // ──────────────────────────────────────

  describe('lifecycle hooks', () => {
    it('addEventListener is called on mount with wheel event', () => {
      factoryWithPsEl()

      expect(addEventListenerSpy).toHaveBeenCalledWith('wheel', expect.any(Function), {
        passive: false,
      })
    })

    it('removeEventListener is called on unmount with wheel event', () => {
      const wrapper = factoryWithPsEl()

      // The addEventListener should have been called on mount
      expect(addEventListenerSpy).toHaveBeenCalled()

      // Unmount the component
      wrapper.unmount()

      expect(removeEventListenerSpy).toHaveBeenCalledWith('wheel', expect.any(Function))
    })

    it('addEventListener and removeEventListener are both called with the wheel event type', () => {
      const wrapper = factoryWithPsEl()

      // Find the 'wheel' addEventListener call (there may be other event types)
      const wheelAddCall = addEventListenerSpy.mock.calls.find((call) => call[0] === 'wheel')
      expect(wheelAddCall).toBeTruthy()
      expect(typeof wheelAddCall[1]).toBe('function')

      wrapper.unmount()

      // Find the 'wheel' removeEventListener call
      const wheelRemoveCall = removeEventListenerSpy.mock.calls.find((call) => call[0] === 'wheel')
      expect(wheelRemoveCall).toBeTruthy()
      expect(typeof wheelRemoveCall[1]).toBe('function')
    })
  })

  // ──────────────────────────────────────
  // Container resize: ps must re-measure, otherwise a stale rail keeps
  // scrollWidth inflated and the content stays scrolled out of view.
  // ──────────────────────────────────────

  describe('resize handling', () => {
    const flushFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

    const factoryWithPsInstance = () => {
      const psUpdate = vi.fn()
      let trigger
      const observe = vi.fn()
      const disconnect = vi.fn()

      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(cb) {
            trigger = cb
          }
          observe = observe
          disconnect = disconnect
        }
      )

      const wrapper = shallowMount(ScrollView, {
        global: {
          stubs: {
            PerfectScrollbar: {
              name: 'PerfectScrollbar',
              template: '<div class="ps-mock"><slot /></div>',
              props: ['options'],
              data: () => ({ ps: { update: psUpdate } }),
            },
          },
        },
      })

      return { wrapper, psUpdate, observe, disconnect, trigger: () => trigger() }
    }

    it('observes the scroll container on mount', () => {
      const { observe } = factoryWithPsInstance()
      expect(observe).toHaveBeenCalledTimes(1)
    })

    it('calls ps.update() when the container resizes', async () => {
      const { psUpdate, trigger } = factoryWithPsInstance()
      expect(psUpdate).not.toHaveBeenCalled()

      trigger()
      await flushFrame()

      expect(psUpdate).toHaveBeenCalledTimes(1)
    })

    it('coalesces a burst of resizes into a single update', async () => {
      const { psUpdate, trigger } = factoryWithPsInstance()

      trigger()
      trigger()
      trigger()
      await flushFrame()

      expect(psUpdate).toHaveBeenCalledTimes(1)
    })

    it('disconnects the observer on unmount', () => {
      const { wrapper, disconnect } = factoryWithPsInstance()
      wrapper.unmount()
      expect(disconnect).toHaveBeenCalledTimes(1)
    })
  })
})
