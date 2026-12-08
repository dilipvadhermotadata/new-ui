import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Sortable.js can't run in jsdom; passthrough that renders the window + lets us
// trigger a reorder via update:modelValue.
vi.mock('vue-draggable-plus', () => ({
  VueDraggable: {
    name: 'VueDraggable',
    props: ['modelValue'],
    emits: ['update:modelValue', 'start', 'end'],
    template: '<div class="stub-vd"><slot /></div>',
  },
}))

import VirtualSortableList from '../virtual-sortable-list.vue'

const ROW = 36

function makeItems(n) {
  return Array.from({ length: n }, (_, i) => `item-${i}`)
}

function mountList(items) {
  return mount(VirtualSortableList, {
    props: { modelValue: items, rowHeight: ROW, overscan: 20 },
    slots: { item: '<template #item="{ item }"><span>{{ item }}</span></template>' },
    attachTo: document.body,
  })
}

function scrollTo(wrapper, scrollTop) {
  const el = wrapper.find('.virtual-sortable-list').element
  Object.defineProperty(el, 'scrollTop', { value: scrollTop, configurable: true })
  Object.defineProperty(el, 'clientHeight', { value: 0, configurable: true })
  return wrapper.find('.virtual-sortable-list').trigger('scroll')
}

describe('VirtualSortableList windowing', () => {
  it('renders only the window, not all rows', () => {
    const wrapper = mountList(makeItems(1000))
    const rendered = wrapper.findAll('.virtual-sortable-row').length
    expect(rendered).toBeGreaterThan(0)
    expect(rendered).toBeLessThan(100) // virtualized: nowhere near 1000
  })

  it('grows the top spacer as it scrolls down and keeps total height constant', () => {
    const wrapper = mountList(makeItems(1000))
    const spacers = () => wrapper.findAll('.virtual-sortable-list > div')
    const top0 = parseInt(spacers()[0].attributes('style').match(/height:\s*(\d+)px/)[1], 10)
    expect(top0).toBe(0)

    return scrollTo(wrapper, 100 * ROW).then(() => {
      const s = spacers()
      const top = parseInt(s[0].attributes('style').match(/height:\s*(\d+)px/)[1], 10)
      const bottom = parseInt(
        s[s.length - 1].attributes('style').match(/height:\s*(\d+)px/)[1],
        10
      )
      // scrolled 100 rows, overscan 20 → window starts at row 80
      expect(top).toBe(80 * ROW)
      const rows = wrapper.findAll('.virtual-sortable-row').length
      expect(top + rows * ROW + bottom).toBe(1000 * ROW)
    })
  })
})

describe('VirtualSortableList grow-during-drag', () => {
  it('extends the window instead of freezing when auto-scrolling mid-drag', async () => {
    const wrapper = mountList(makeItems(1000))
    const vd = wrapper.findComponent({ name: 'VueDraggable' })
    const rowsBefore = wrapper.findAll('.virtual-sortable-row').length
    const topBefore = wrapper
      .findAll('.virtual-sortable-list > div')[0]
      .attributes('style')

    vd.vm.$emit('start')
    await scrollTo(wrapper, 200 * ROW) // auto-scroll far past the initial window

    // window grew (more targets rendered) and the top of it did not move
    expect(wrapper.findAll('.virtual-sortable-row').length).toBeGreaterThan(rowsBefore)
    expect(wrapper.findAll('.virtual-sortable-list > div')[0].attributes('style')).toBe(
      topBefore
    )
  })
})

describe('VirtualSortableList reorder index offset', () => {
  it('maps a window reorder back to the full list at offset 0', async () => {
    const items = makeItems(1000)
    const wrapper = mountList(items)
    const vd = wrapper.findComponent({ name: 'VueDraggable' })

    const reordered = [...vd.props('modelValue')]
    ;[reordered[0], reordered[1]] = [reordered[1], reordered[0]] // swap first two
    vd.vm.$emit('update:modelValue', reordered)
    await wrapper.vm.$nextTick()

    const emitted = wrapper.emitted('update:model-value').at(-1)[0]
    expect(emitted.length).toBe(1000)
    expect(emitted[0]).toBe('item-1')
    expect(emitted[1]).toBe('item-0')
    expect(emitted[2]).toBe('item-2')
  })

  it('preserves rows before the window when reordering while scrolled', async () => {
    const items = makeItems(1000)
    const wrapper = mountList(items)
    await scrollTo(wrapper, 100 * ROW) // window starts at row 80

    const vd = wrapper.findComponent({ name: 'VueDraggable' })
    const reordered = [...vd.props('modelValue')]
    ;[reordered[0], reordered[1]] = [reordered[1], reordered[0]]
    vd.vm.$emit('update:modelValue', reordered)
    await wrapper.vm.$nextTick()

    const emitted = wrapper.emitted('update:model-value').at(-1)[0]
    expect(emitted.length).toBe(1000)
    // rows before the window are untouched
    expect(emitted.slice(0, 80)).toEqual(items.slice(0, 80))
    // the swap landed at the window offset
    expect(emitted[80]).toBe('item-81')
    expect(emitted[81]).toBe('item-80')
  })
})
