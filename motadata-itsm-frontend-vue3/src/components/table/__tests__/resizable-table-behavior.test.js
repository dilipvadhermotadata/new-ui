import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import ResizableTable from '../resizable-table.vue'

// jsdom has no layout: derive offsetWidth from the inline width so drags are observable.
const widthOf = (el) => parseInt(el.style.width, 10) || Number(el.dataset.w) || 0

const tableHtml = (heads) =>
  `<table><thead><tr>${heads.join('')}</tr></thead><tbody><tr><td>x</td></tr></tbody></table>`
const th = (w, extra = '') => `<th data-w="${w}" ${extra}>h${w}</th>`

let wrapper
let updateSpy
const mountTable = (heads, props = {}, provide = {}) => {
  wrapper = mount(ResizableTable, {
    attachTo: document.body,
    props: { useScroll: false, ...props },
    slots: { default: tableHtml(heads) },
    global: { provide },
  })
  return wrapper
}
const bars = () => wrapper.element.querySelectorAll('.resize-handler')
const heads = () => [...wrapper.element.querySelectorAll('thead th')]
const move = (target, movementX) => {
  const e = new MouseEvent('mousemove', { bubbles: true })
  Object.defineProperty(e, 'movementX', { value: movementX })
  target.dispatchEvent(e)
}
const lastWidths = (name) => wrapper.emitted(name).at(-1)[0]

beforeEach(() => {
  vi.useFakeTimers()
  updateSpy = vi.fn()
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get() {
      return widthOf(this)
    },
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
  delete HTMLElement.prototype.offsetWidth
  document.body.style.cursor = ''
})

describe('ResizableTable column widths', () => {
  it('adds one handle between each pair of resizable headers, skipping checkbox/non-resizable', () => {
    mountTable([
      '<th class="checkbox" data-w="40"></th>',
      th(200),
      th(150),
      th(100, 'class="non-resizable"'),
      th(300),
    ])
    // 3 resizable headers -> 2 handles
    expect(bars()).toHaveLength(2)
  })

  it('emits initial widths, flooring at 80px and honouring a larger minWidth', () => {
    mountTable([th(30), th(200), th(60, 'style="min-width: 140px"')])
    expect(lastWidths('width-changed')).toEqual([80, 200, 140])
  })

  it('uses td cells as headers when the thead has no th', () => {
    mountTable(['<td data-w="150">a</td>', '<td data-w="160">b</td>'])
    expect(bars()).toHaveLength(1)
    expect(lastWidths('width-changed')).toEqual([150, 160])
  })

  it('builds nothing when the table has no headers', () => {
    mountTable([])
    expect(bars()).toHaveLength(0)
    expect(wrapper.emitted('width-changed')).toBeUndefined()
  })

  it('logs an error when no table is slotted in', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    wrapper = mount(ResizableTable, {
      props: { useScroll: false },
      slots: { default: '<div>no table</div>' },
    })
    expect(err).toHaveBeenCalledWith('Please provide table tag inside resizeable table')
    err.mockRestore()
  })

  it('wraps the table in the scroll view when useScroll is on', () => {
    mountTable([th(100), th(100)], { useScroll: true })
    expect(wrapper.find('.resizable-table-scroll-container').exists()).toBe(true)
    expect(bars()).toHaveLength(1)
  })
})

describe('ResizableTable dragging', () => {
  const startDrag = async (index = 0) => {
    bars()[index].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  }

  it('locks the grabbed header width and shows the resize cursor', () => {
    mountTable([th(200), th(150)])
    startDrag(0)
    expect(document.body.style.cursor).toBe('col-resize')
    expect(heads().map((h) => h.style.width)).toEqual(['200px', '150px'])
  })

  it('grows the dragged column by the mouse movement', () => {
    mountTable([th(200), th(150)])
    startDrag(0)
    move(wrapper.element.querySelector('table'), 30)
    expect(heads()[0].style.width).toBe('230px')
    expect(heads()[1].style.width).toBe('150px')
  })

  it('also tracks movement over the handle container', () => {
    mountTable([th(200), th(150)])
    startDrag(0)
    move(bars()[0].parentElement, -20)
    expect(heads()[0].style.width).toBe('180px')
  })

  it.each([
    ['floors at 80px', '', -500, '80px'],
    ['stops at the column minWidth', 'style="min-width: 120px"', -500, '120px'],
  ])('shrinking %s', (_, extra, dx, expected) => {
    mountTable([th(200, extra), th(150)])
    startDrag(0)
    move(wrapper.element.querySelector('table'), dx)
    expect(heads()[0].style.width).toBe(expected)
  })

  it('ignores mouse movement when no drag is in progress', () => {
    mountTable([th(200), th(150)])
    move(wrapper.element.querySelector('table'), 50)
    expect(heads()[0].style.width).toBe('')
  })

  it('releasing the mouse ends the drag and emits resize-done with the final widths', () => {
    mountTable([th(200), th(150)])
    startDrag(0)
    move(wrapper.element.querySelector('table'), 40)
    vi.advanceTimersByTime(20)
    document.dispatchEvent(new MouseEvent('mouseup'))
    expect(document.body.style.cursor).toBe('')
    expect(wrapper.emitted('resize-done')).toHaveLength(1)
    // a later mouseup without a drag is a no-op
    document.dispatchEvent(new MouseEvent('mouseup'))
    expect(wrapper.emitted('resize-done')).toHaveLength(1)
  })

  it('persists the dragged width through width-changed after the debounce', () => {
    mountTable([th(200), th(150)])
    startDrag(0)
    move(wrapper.element.querySelector('table'), 40)
    vi.advanceTimersByTime(200)
    expect(lastWidths('width-changed')[0]).toBe(240)
  })
})

describe('ResizableTable disabled', () => {
  it('renders no handles when disabled', () => {
    mountTable([th(200), th(150)], { disabled: true })
    expect(bars()).toHaveLength(0)
  })

  it('builds handles when re-enabled and removes them when disabled again', async () => {
    mountTable([th(200), th(150)], { disabled: true })
    await wrapper.setProps({ disabled: false })
    await vi.runAllTimersAsync()
    expect(bars()).toHaveLength(1)
    await wrapper.setProps({ disabled: true })
    expect(bars()).toHaveLength(0)
  })
})

describe('ResizableTable header hover and reflow', () => {
  it('shows the handles while the header row is hovered', () => {
    mountTable([th(200), th(150)])
    const tr = wrapper.element.querySelector('thead > tr')
    const container = bars()[0].parentElement
    tr.dispatchEvent(new MouseEvent('mouseenter'))
    expect(container.classList.contains('thead-hover')).toBe(true)
    tr.dispatchEvent(new MouseEvent('mouseleave'))
    expect(container.classList.contains('thead-hover')).toBe(false)
  })

  it('re-aligns handles when the table is resized by the browser', () => {
    let notify
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb) {
          notify = cb
        }
        observe() {}
        disconnect() {}
      }
    )
    mountTable([th(200), th(150)])
    wrapper.emitted('width-changed').length = 0
    heads()[0].dataset.w = '260'
    notify()
    vi.advanceTimersByTime(300)
    expect(lastWidths('width-changed')[0]).toBe(260)
  })

  it('does not re-align on browser resize while disabled', () => {
    let notify
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb) {
          notify = cb
        }
        observe() {}
        disconnect() {}
      }
    )
    mountTable([th(200), th(150)], { disabled: true })
    notify()
    vi.advanceTimersByTime(300)
    expect(wrapper.emitted('width-changed')).toBeUndefined()
  })

  it('tells the surrounding scroll container to re-measure after a re-align', () => {
    mountTable([th(200), th(150)], {}, { 'floto-scroll-context': { update: updateSpy } })
    vi.advanceTimersByTime(50)
    expect(updateSpy).toHaveBeenCalled()
  })

  it('stops listening on unmount', () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    mountTable([th(200), th(150)])
    wrapper.unmount()
    wrapper = null
    expect(remove).toHaveBeenCalledWith('mouseup', expect.any(Function))
    remove.mockRestore()
  })
})
