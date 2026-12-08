import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoExpandableView from '../_base-expandable-view.vue'

describe('FlotoExpandableView', () => {
  const factory = (props = {}, slots = {}) =>
    shallowMount(FlotoExpandableView, { props, slots })

  it('renders with default collapsed state', () => {
    const wrapper = factory({}, { default: 'Content' })
    expect(wrapper.exists()).toBe(true)
    // default slot content should not be visible when collapsed
    expect(wrapper.text()).not.toContain('Content')
  })

  it('renders with defaultExpanded=true', () => {
    const wrapper = factory({ defaultExpanded: true }, { default: 'Content' })
    // the inner div (v-if="expanded") should exist
    expect(wrapper.text()).toContain('Content')
  })

  it('expand() emits change with true', async () => {
    const wrapper = factory()
    wrapper.vm.expand()
    await wrapper.vm.$nextTick()
    const changeEvents = wrapper.emitted('change')
    // First emit is from onMounted (false), second from expand (true)
    expect(changeEvents[changeEvents.length - 1]).toEqual([true])
  })

  it('expand() does not emit again if already expanded', async () => {
    const wrapper = factory({ defaultExpanded: true })
    await wrapper.vm.$nextTick()
    const countBefore = wrapper.emitted('change').length
    wrapper.vm.expand()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change').length).toBe(countBefore)
  })

  it('collapse() emits change with false', async () => {
    const wrapper = factory({ defaultExpanded: true })
    wrapper.vm.collapse()
    await wrapper.vm.$nextTick()
    const changeEvents = wrapper.emitted('change')
    expect(changeEvents[changeEvents.length - 1]).toEqual([false])
  })

  it('collapse() does not emit if already collapsed', async () => {
    const wrapper = factory({ defaultExpanded: false })
    await wrapper.vm.$nextTick()
    const countBefore = wrapper.emitted('change').length
    wrapper.vm.collapse()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change').length).toBe(countBefore)
  })

  it('toggle() switches from collapsed to expanded', async () => {
    const wrapper = factory()
    wrapper.vm.toggle()
    await wrapper.vm.$nextTick()
    const changeEvents = wrapper.emitted('change')
    expect(changeEvents[changeEvents.length - 1]).toEqual([true])
  })

  it('toggle() switches from expanded to collapsed', async () => {
    const wrapper = factory({ defaultExpanded: true })
    wrapper.vm.toggle()
    await wrapper.vm.$nextTick()
    const changeEvents = wrapper.emitted('change')
    expect(changeEvents[changeEvents.length - 1]).toEqual([false])
  })

  it('watch updates expanded when defaultExpanded prop changes', async () => {
    const wrapper = factory({ defaultExpanded: false })
    await wrapper.setProps({ defaultExpanded: true })
    await wrapper.vm.$nextTick()
    // After prop change, expanded should be true, so default slot should render
    const slotWrapper = factory({ defaultExpanded: false }, { default: 'Visible' })
    await slotWrapper.setProps({ defaultExpanded: true })
    await slotWrapper.vm.$nextTick()
    expect(slotWrapper.text()).toContain('Visible')
  })

  it('emits change on mounted with initial value', () => {
    const wrapper = factory()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([false])
  })

  it('emits change on mounted with true when defaultExpanded is true', () => {
    const wrapper = factory({ defaultExpanded: true })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([true])
  })

  it('trigger slot receives expand, collapse, toggle, expanded bindings', () => {
    let slotProps = null
    const wrapper = shallowMount(FlotoExpandableView, {
      slots: {
        trigger: (props) => {
          slotProps = props
          return 'trigger'
        },
      },
    })
    expect(slotProps).toBeTruthy()
    expect(typeof slotProps.expand).toBe('function')
    expect(typeof slotProps.collapse).toBe('function')
    expect(typeof slotProps.toggle).toBe('function')
    expect(slotProps.expanded).toBe(false)
  })

  it('default slot is only rendered when expanded', async () => {
    const wrapper = factory({ defaultExpanded: false }, { default: 'Hidden content' })
    // collapsed: content should not be visible
    expect(wrapper.text()).not.toContain('Hidden content')

    // expand
    wrapper.vm.expand()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Hidden content')
  })
})
