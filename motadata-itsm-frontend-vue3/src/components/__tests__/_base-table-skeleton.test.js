import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import TableSkeleton from '@/components/_base-table-skeleton.vue'

const rowCount = (w) => w.findAll('.skeleton-row').length - 1

describe('FlotoTableSkeleton', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('renders a header cell per column and the given number of rows', () => {
    const w = mount(TableSkeleton, { props: { rows: 4, columns: 3 } })
    expect(w.find('.skeleton-row--header').findAll('.skeleton-bar')).toHaveLength(3)
    expect(rowCount(w)).toBe(4)
    expect(w.findAll('.skeleton-row')[1].findAll('.skeleton-bar')).toHaveLength(3)
    w.unmount()
  })

  it('caps the row animation delay at 12 steps and cycles cell weights', () => {
    const w = mount(TableSkeleton, { props: { rows: 14, columns: 9 } })
    const rows = w.findAll('.skeleton-row')
    expect(rows[14].attributes('style')).toContain('--row-delay: 0.6')
    expect(
      w.find('.skeleton-row--header').findAll('.skeleton-bar')[0].attributes('style')
    ).toContain('2.6 1 0')
    expect(
      w.find('.skeleton-row--header').findAll('.skeleton-bar')[8].attributes('style')
    ).toContain('2.6 1 0')
    w.unmount()
  })

  it('measures rows from available height, growing then shrinking with a floor of 3', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame', (cb) => setTimeout(cb, 0))
    vi.stubGlobal('cancelAnimationFrame', (id) => clearTimeout(id))
    const w = mount(TableSkeleton, { props: { rowHeight: 10 } })
    const el = w.element
    Object.defineProperty(el, 'clientHeight', { value: 200, configurable: true })
    el.getBoundingClientRect = () => ({ top: 0, height: 200 })
    vi.advanceTimersByTime(10)
    await w.vm.$nextTick()
    expect(rowCount(w)).toBeGreaterThan(8)

    Object.defineProperty(el, 'clientHeight', { value: 20, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 16, configurable: true })
    window.dispatchEvent(new Event('resize'))
    vi.advanceTimersByTime(10)
    await w.vm.$nextTick()
    expect(rowCount(w)).toBe(3)
    w.unmount()
  })

  it('observes resizes and cleans up on unmount', () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe
        disconnect = disconnect
      }
    )
    const remove = vi.spyOn(window, 'removeEventListener')
    const host = document.createElement('div')
    document.body.appendChild(host)
    const w = mount(TableSkeleton, { attachTo: host })
    expect(observe).toHaveBeenCalledTimes(2)
    w.unmount()
    expect(disconnect).toHaveBeenCalled()
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
    host.remove()
  })
})
