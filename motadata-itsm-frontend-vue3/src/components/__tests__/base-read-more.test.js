import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: vi.fn((k) => k) }),
}))

import BaseReadMore from '../_base-read-more.vue'

describe('FlotoReadMore', () => {
  const factory = (props = {}, options = {}) => {
    return shallowMount(BaseReadMore, {
      props,
      ...options,
    })
  }

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = factory(
      {},
      {
        slots: { default: '<p>Hello World</p>' },
      }
    )
    expect(wrapper.html()).toContain('Hello World')
  })

  it('does not show read more link initially (shouldShowLink is false when contentHeight <= height)', () => {
    const wrapper = factory({ height: 160 })
    // contentHeight is undefined initially, so shouldShowLink is false
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(false)
  })

  it('with with-icon, both read more and read less stay a link', async () => {
    const wrapper = factory({ withIcon: true, height: 100 })
    const state = wrapper.vm.$.setupState
    state.calculatingHeight = false
    state.contentHeight = 500
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(true)

    state.expanded = true
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('does not cap max-height when expanded (lets late-growing content show fully)', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.calculatingHeight = false
    state.contentHeight = 500
    state.expanded = true
    expect(state.contentStyle.maxHeight).toBe('none')
  })

  it('caps max-height to the height prop when collapsed', () => {
    const wrapper = factory({ height: 160 })
    const state = wrapper.vm.$.setupState
    state.calculatingHeight = false
    state.expanded = false
    expect(state.contentStyle.maxHeight).toBe('160px')
  })

  it('applies hidden style during height calculation', () => {
    // During mount, calculatingHeight starts as true
    const wrapper = factory()
    // The container should have position absolute and visibility hidden
    // since calculatingHeight is true initially
    const container = wrapper.element
    // calculatingHeight is set to true then async nextTick sets it to false
    // On initial render calculatingHeight is true
    expect(container.style.position).toBe('absolute')
    expect(container.style.visibility).toBe('hidden')
  })

  // Regression: measuring pulls the container out of flow, which collapses any
  // ancestor scroller and lets the browser clamp its scrollTop to 0 — stranding
  // the reader at the top. onUpdated must therefore not treat an attribute-only
  // mutation (a highlight class flipping off) as a content change.
  it('ignores attribute-only slot changes when deciding to re-measure', async () => {
    const wrapper = factory({}, { slots: { default: '<p class="a">Same text</p>' } })
    const state = wrapper.vm.$.setupState
    state.calculateContentHeight()
    await wrapper.vm.$nextTick()
    const signatureBefore = state.lastContent

    wrapper.find('p').element.className = 'a highlighted'
    expect(state.contentSignature()).toBe(signatureBefore)
  })

  // Content opened through expand() (the caller's own affordance — e.g. an
  // attachment count) may still measure under the cap, but it must stay
  // closable or the reader is stuck with no way back.
  it('keeps the toggle available once expanded, even if the content fits', async () => {
    const wrapper = factory({ height: 160 })
    const state = wrapper.vm.$.setupState
    state.contentHeight = 20 // well under the cap: no toggle on its own
    expect(state.showToggle).toBe(false)

    state.expand()
    await wrapper.vm.$nextTick()
    expect(state.showToggle).toBe(true)
  })

  it('drops the toggle again once collapsed and the content fits', async () => {
    const wrapper = factory({ height: 160 })
    const state = wrapper.vm.$.setupState
    state.contentHeight = 20
    state.expand()
    await wrapper.vm.$nextTick()
    state.toggle()
    await wrapper.vm.$nextTick()
    expect(state.expanded).toBe(false)
    expect(state.showToggle).toBe(false)
  })

  it('emits update:expanded so a parent can mirror the state', async () => {
    const wrapper = factory({ height: 160 })
    const state = wrapper.vm.$.setupState
    state.expand()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    state.toggle()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:expanded')).toEqual([[true], [false]])
  })

  it('falls back to the translated read_more / read_less pair by default', async () => {
    const wrapper = factory({ height: 160 })
    const state = wrapper.vm.$.setupState
    expect(state.toggleLabel).toBe('read_more')
    state.expand()
    await wrapper.vm.$nextTick()
    expect(state.toggleLabel).toBe('read_less')
  })

  it('uses the caller-supplied titles when given', async () => {
    const wrapper = factory({
      height: 160,
      readMoreTitle: 'View full message',
      readLessTitle: 'View less',
    })
    const state = wrapper.vm.$.setupState
    expect(state.toggleLabel).toBe('View full message')
    state.expand()
    await wrapper.vm.$nextTick()
    expect(state.toggleLabel).toBe('View less')
  })

  // viewOnly surfaces (the ticket sidebar's custom-field rows) are too narrow to
  // show a long value expanded, so the toggle hands off to a dialog instead of
  // growing the row.
  it('emits view instead of expanding when viewOnly', async () => {
    const wrapper = factory({ height: 160, viewOnly: true, readMoreTitle: 'View More' })
    const state = wrapper.vm.$.setupState
    state.contentHeight = 500
    await wrapper.vm.$nextTick()
    expect(state.toggleLabel).toBe('View More')

    state.toggle()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('view')).toHaveLength(1)
    expect(state.expanded).toBe(false)
    expect(wrapper.emitted('update:expanded')).toBeUndefined()
  })

  it('still expands in place when viewOnly is not set', async () => {
    const wrapper = factory({ height: 160 })
    const state = wrapper.vm.$.setupState
    state.contentHeight = 500
    state.toggle()
    await wrapper.vm.$nextTick()
    expect(state.expanded).toBe(true)
    expect(wrapper.emitted('view')).toBeUndefined()
  })

  it('does not report the measurement pass as a user toggle', async () => {
    const wrapper = factory({ height: 160 })
    wrapper.vm.$.setupState.calculateContentHeight()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:expanded')).toBeUndefined()
  })
})
