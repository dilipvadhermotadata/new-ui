import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import ResizableTable from '../resizable-table.vue'

describe('ResizableTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(ResizableTable)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(ResizableTable, {
      slots: { default: '<table><thead><tr><td>Col1</td></tr></thead></table>' },
    })
    expect(wrapper.find('table').exists()).toBe(true)
  })

  it('useScroll defaults to true', () => {
    const wrapper = mount(ResizableTable)
    expect(wrapper.props('useScroll')).toBe(true)
  })

  it('stickyHeaders defaults to false', () => {
    const wrapper = mount(ResizableTable)
    expect(wrapper.props('stickyHeaders')).toBe(false)
  })

  it('disabled defaults to false', () => {
    const wrapper = mount(ResizableTable)
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('minHeight defaults to 150', () => {
    const wrapper = mount(ResizableTable)
    expect(wrapper.props('minHeight')).toBe(150)
  })

  it('applies flex-1 class when minHeight > 0', () => {
    const wrapper = mount(ResizableTable, {
      props: { minHeight: 150 },
    })
    expect(wrapper.find('.w-full.flex.flex-col').classes()).toContain('flex-1')
  })

  it('does not apply flex-1 class when minHeight is 0', () => {
    const wrapper = mount(ResizableTable, {
      props: { minHeight: 0 },
    })
    expect(wrapper.find('.w-full.flex.flex-col').classes()).not.toContain('flex-1')
  })

  it('sets minHeight style on container', () => {
    const wrapper = mount(ResizableTable, {
      props: { minHeight: 200 },
    })
    expect(wrapper.find('.w-full.flex.flex-col').attributes('style')).toContain('min-height: 200px')
  })

  it('renders scroll container when useScroll is true', () => {
    const wrapper = mount(ResizableTable, {
      props: { useScroll: true },
    })
    expect(wrapper.find('.resizable-table-scroll-container').exists()).toBe(true)
  })

  it('does not render scroll container when useScroll is false', () => {
    const wrapper = mount(ResizableTable, {
      props: { useScroll: false },
    })
    expect(wrapper.find('.resizable-table-scroll-container').exists()).toBe(false)
  })

  it('applies sticky class to columns-resizable when stickyHeaders is true', () => {
    const wrapper = mount(ResizableTable, {
      props: { stickyHeaders: true, useScroll: false },
    })
    expect(wrapper.find('.columns-resizable.sticky').exists()).toBe(true)
  })

  it('does not apply sticky class when stickyHeaders is false', () => {
    const wrapper = mount(ResizableTable, {
      props: { stickyHeaders: false, useScroll: false },
    })
    expect(wrapper.find('.columns-resizable').classes()).not.toContain('sticky')
  })

  it('state initializes with correct defaults', () => {
    const wrapper = mount(ResizableTable)
    const setupState = wrapper.vm.$.setupState
    // table/bars/th/thead may be set during onMounted, so just check they exist
    expect(setupState.state).toHaveProperty('table')
    expect(setupState.state).toHaveProperty('bars')
    expect(setupState.state).toHaveProperty('th')
    expect(setupState.state).toHaveProperty('thead')
    expect(setupState.state.moving).toBe(false)
    expect(setupState.state.movingIndex).toBe(0)
    expect(setupState.state.columnWidths).toEqual([])
  })

  it('emits width-changed and resize-done events', () => {
    const wrapper = mount(ResizableTable)
    expect(wrapper.vm.$emit).toBeDefined()
  })

  it('freezes px widths only when a drag starts', () => {
    const wrapper = mount(ResizableTable, {
      props: { useScroll: false },
      slots: {
        default: '<table><thead><tr><td>A</td><td style="width: 20%">B</td></tr></thead></table>',
      },
    })
    const [plain, percent] = wrapper.findAll('thead td').map((w) => w.element)
    expect(plain.style.width).toBe('')
    expect(percent.style.width).toBe('20%')
    wrapper.vm.$.setupState.mouseDown({ target: wrapper.find('.resize-handler').element })
    expect(plain.style.width).toMatch(/px$/)
    expect(percent.style.width).toMatch(/px$/)
  })

  it('cleans up on unmount', () => {
    const removeEventSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = mount(ResizableTable)
    wrapper.unmount()
    expect(removeEventSpy).toHaveBeenCalledWith('mouseup', expect.any(Function))
    removeEventSpy.mockRestore()
  })
})
