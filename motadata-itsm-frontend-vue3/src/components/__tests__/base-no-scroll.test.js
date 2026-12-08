import { describe, it, expect } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { defineComponent, h, provide } from 'vue'
import FlotoFixedView from '../_base-no-scroll.vue'
import { FIXED_VIEW_CONTEXT } from '../fixed-view-context'

describe('FlotoFixedView', () => {
  function mountComponent(options = {}) {
    return shallowMount(FlotoFixedView, options)
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // admin-ui.less keys its Safari flex-layout rules (Bug 47505) off these hooks
  it('exposes stable hook classes on each wrapper level', () => {
    const wrapper = mountComponent()
    expect(wrapper.classes()).toContain('floto-fixed-view')
    expect(wrapper.find('.floto-fixed-view__col').exists()).toBe(true)
    expect(wrapper.find('.floto-fixed-view__fill').classes()).toContain('h-0')
    expect(wrapper.find('.floto-fixed-view__body').exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountComponent({
      slots: { default: '<p class="content">Hello world</p>' },
    })
    expect(wrapper.find('.content').exists()).toBe(true)
    expect(wrapper.find('.content').text()).toBe('Hello world')
  })

  it('applies h-0 class when noHeight is true (default)', () => {
    const wrapper = mountComponent()
    const overflowDiv = wrapper.find('.min-h-full')
    expect(overflowDiv.classes()).toContain('h-0')
  })

  it('does not apply h-0 class when noHeight is false', () => {
    const wrapper = mountComponent({
      props: { noHeight: false },
    })
    const overflowDiv = wrapper.find('.min-h-full')
    expect(overflowDiv.classes()).not.toContain('h-0')
  })

  it('applies overflow-y-hidden class when hideVerticalOverflow is true (default)', () => {
    const wrapper = mountComponent()
    const innerDiv = wrapper.find('.overflow-x-hidden.flex-grow')
    expect(innerDiv.classes()).toContain('overflow-y-hidden')
  })

  it('does not apply overflow-y-hidden when hideVerticalOverflow is false', () => {
    const wrapper = mountComponent({
      props: { hideVerticalOverflow: false },
    })
    const innerDiv = wrapper.find('.overflow-x-hidden.flex-grow')
    expect(innerDiv.classes()).not.toContain('overflow-y-hidden')
  })

  it('accepts gutter prop', () => {
    const wrapper = mountComponent({
      props: { gutter: 20 },
    })
    // gutter prop is accepted but not used in template directly
    expect(wrapper.props('gutter')).toBe(20)
  })

  it('has correct default prop values', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('gutter')).toBe(46)
    expect(wrapper.props('noHeight')).toBe(true)
    expect(wrapper.props('hideVerticalOverflow')).toBe(true)
  })

  it('has flex layout classes on root element', () => {
    const wrapper = mountComponent()
    expect(wrapper.classes()).toContain('flex')
    expect(wrapper.classes()).toContain('flex-1')
    expect(wrapper.classes()).toContain('min-w-0')
    expect(wrapper.classes()).toContain('h-full')
  })

  describe('flattenNested (Bug 47505)', () => {
    const NoFlattenScope = defineComponent({
      setup(_, { slots }) {
        provide(FIXED_VIEW_CONTEXT, { flattenNested: false })
        return () => slots.default()
      },
    })

    const realStubs = { global: { stubs: { FlotoFixedView: false } } }

    function mountNested(innerProps = {}, { insideScroll = false } = {}) {
      const inner = () => h(FlotoFixedView, { class: 'inner', ...innerProps }, () => h('p', 'x'))
      return mount(FlotoFixedView, {
        ...realStubs,
        props: { flattenNested: true },
        slots: { default: () => (insideScroll ? h(NoFlattenScope, null, inner) : inner()) },
      })
    }

    it('keeps the four-level markup for a top-level view even when it allows flattening', () => {
      const wrapper = mountNested()
      expect(wrapper.classes()).not.toContain('floto-fixed-view--flat')
      expect(wrapper.find('.floto-fixed-view__col').exists()).toBe(true)
    })

    it('collapses a nested fill view to one box', () => {
      const inner = mountNested().find('.inner.floto-fixed-view')
      expect(inner.classes()).toContain('floto-fixed-view--flat')
      expect(inner.classes()).toEqual(
        expect.arrayContaining(['flex-col', 'min-h-0', 'overflow-hidden'])
      )
      expect(inner.find('.floto-fixed-view__col').exists()).toBe(false)
      expect(inner.find('p').exists()).toBe(true)
    })

    it('keeps content-sized nested views intact', () => {
      expect(
        mountNested({ noHeight: false }).find('.inner.floto-fixed-view').classes()
      ).not.toContain('floto-fixed-view--flat')
      expect(
        mountNested({ hideVerticalOverflow: false }).find('.inner.floto-fixed-view').classes()
      ).not.toContain('floto-fixed-view--flat')
    })

    it('does not collapse views inside a scroll view, whose height follows content', () => {
      const inner = mountNested({}, { insideScroll: true }).find('.inner.floto-fixed-view')
      expect(inner.classes()).not.toContain('floto-fixed-view--flat')
    })

    it('does not collapse nested views unless an ancestor opts in', () => {
      const wrapper = mount(FlotoFixedView, {
        ...realStubs,
        slots: { default: () => h(FlotoFixedView, { class: 'inner' }) },
      })
      expect(wrapper.find('.inner.floto-fixed-view').classes()).not.toContain(
        'floto-fixed-view--flat'
      )
    })
  })
})
