import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import { Collapse } from 'ant-design-vue'
import { ChartBar, CopyPlus, SquarePen } from '@lucide/vue'
import MIcon, { MLucideLibrary, lucideRegistry } from '@ui/components/Icon'
import { MCollapse } from '@ui/components/Collapse'
import lucideIcons from '../lucide'
import lucideCustomIcons, { custom } from '../lucide-custom'

const mountIcon = (props) =>
  mount(MIcon, {
    props,
    global: { stubs: { 'font-awesome-icon': { template: '<svg class="fa-stub" />' } } },
  })

describe('MIcon Lucide resolution', () => {
  beforeEach(() => {
    Object.keys(lucideRegistry).forEach((k) => delete lucideRegistry[k])
  })

  it('falls back to FontAwesome while the registry is empty', () => {
    const wrapper = mountIcon({ name: 'pencil' })
    expect(wrapper.find('svg.fa-stub').exists()).toBe(true)
    expect(wrapper.find('svg.lucide').exists()).toBe(false)
  })

  it('renders Lucide once a name is registered', () => {
    MLucideLibrary.add(lucideIcons)
    const wrapper = mountIcon({ name: 'pencil' })
    expect(wrapper.find('svg.lucide').exists()).toBe(true)
    expect(wrapper.find('svg.fa-stub').exists()).toBe(false)
  })

  it('honours rotate and flip on Lucide glyphs (MCollapse expand arrow)', () => {
    MLucideLibrary.add(lucideIcons)
    expect(
      mountIcon({ name: 'chevron-right', rotate: '90' }).find('svg.lucide').attributes('style')
    ).toContain('rotate(90deg)')
    expect(
      mountIcon({ name: 'chevron-right', flip: 'both' }).find('svg.lucide').attributes('style')
    ).toContain('scaleX(-1) scaleY(-1)')
    expect(
      mountIcon({ name: 'chevron-right' }).find('svg.lucide').attributes('style')
    ).toBeUndefined()
  })

  it('keeps unregistered names on FontAwesome', () => {
    MLucideLibrary.add(lucideIcons)
    const wrapper = mountIcon({ name: 'trash-undo-alt' })
    expect(wrapper.find('svg.fa-stub').exists()).toBe(true)
  })

  it('never resolves Lucide for fas/fad weights', () => {
    MLucideLibrary.add(lucideIcons)
    expect(mountIcon({ name: 'user', type: 'fas' }).find('svg.fa-stub').exists()).toBe(true)
    expect(mountIcon({ name: 'bell', type: 'fad' }).find('svg.fa-stub').exists()).toBe(true)
  })

  it('maps FA size tokens to matching em dimensions', () => {
    MLucideLibrary.add(lucideIcons)
    const svg = mountIcon({ name: 'search', size: '2x' }).find('svg.lucide')
    expect(svg.attributes('width')).toBe('2em')
    expect(svg.attributes('height')).toBe('2em')
  })

  it('defaults to md, a fixed 1rem so button font-size does not shrink it', () => {
    MLucideLibrary.add(lucideIcons)
    const svg = mountIcon({ name: 'search' }).find('svg.lucide')
    expect(svg.attributes('width')).toBe('1rem')
    expect(svg.attributes('height')).toBe('1rem')
  })

  it('keeps xs–md on a fixed rem scale and lg–xl relative to the text', () => {
    MLucideLibrary.add(lucideIcons)
    const width = (size) =>
      mountIcon({ name: 'search', size }).find('svg.lucide').attributes('width')
    expect(['xs', 'sm', 'md', 'lg', 'xl'].map(width)).toEqual([
      '0.75rem',
      '0.875rem',
      '1rem',
      '1.25em',
      '1.5em',
    ])
  })

  it('draws the MCollapse chevron at md and turns it while the panel is open', () => {
    MLucideLibrary.add(lucideIcons)
    const mountCollapse = (activeKey) =>
      mount(MCollapse, {
        props: { activeKey },
        slots: { default: () => h(Collapse.Panel, { key: 'a', header: 'A' }, () => 'body') },
        global: { stubs: { MIcon: false } },
      })
    const closed = mountCollapse([]).find('svg.lucide')
    expect(closed.attributes('width')).toBe('1rem')
    expect(closed.attributes('style')).toBeUndefined()
    expect(mountCollapse(['a']).find('svg.lucide').attributes('style')).toContain('rotate(90deg)')
  })

  it('every mapped name resolves to a real component', () => {
    const broken = Object.entries(lucideIcons).filter(([, c]) => typeof c !== 'function')
    expect(broken.map(([n]) => n)).toEqual([])
  })

  it('builds a stroke custom icon from a bare path string', () => {
    MLucideLibrary.add({ 'my-thing': custom('M4 4h16v16H4z') })
    const svg = mountIcon({ name: 'my-thing', size: '2x' }).find('svg.lucide')
    expect(svg.attributes('width')).toBe('2em')
    expect(svg.attributes('viewBox')).toBe('0 0 24 24')
    expect(svg.attributes('fill')).toBe('none')
    expect(svg.attributes('stroke')).toBe('currentColor')
    expect(svg.attributes('stroke-width')).toBe('2')
    expect(svg.findAll('path').map((p) => p.attributes('d'))).toEqual(['M4 4h16v16H4z'])
  })

  it('supports multi-path custom icons', () => {
    MLucideLibrary.add({ 'multi-thing': custom(['M4 4h16v16H4z', 'M9 9h6v6H9z']) })
    const paths = mountIcon({ name: 'multi-thing' }).findAll('svg.lucide path')
    expect(paths.map((p) => p.attributes('d'))).toEqual(['M4 4h16v16H4z', 'M9 9h6v6H9z'])
  })

  it('renders a filled legacy glyph on its own viewBox with no stroke', () => {
    MLucideLibrary.add({
      legacy: custom({ filled: true, viewBox: '0 0 48 48', d: 'M18 20H20V28H18z' }),
    })
    const svg = mountIcon({ name: 'legacy' }).find('svg.lucide')
    expect(svg.attributes('viewBox')).toBe('0 0 48 48')
    expect(svg.attributes('fill')).toBe('currentColor')
    expect(svg.attributes('stroke')).toBe('none')
    expect(svg.find('path').attributes('d')).toBe('M18 20H20V28H18z')
  })

  // import-filter.vue renders this name; it lived in the retired custom.js.
  it('resolves filter-import to the filled funnel-arrow glyph', () => {
    MLucideLibrary.add(lucideCustomIcons)
    const svg = mountIcon({ name: 'filter-import' }).find('svg.lucide')
    expect(svg.attributes('viewBox')).toBe('0 0 64 64')
    expect(svg.attributes('fill')).toBe('currentColor')
  })

  it('renders pasted <svg> markup verbatim, sized by the size prop', () => {
    MLucideLibrary.add({
      pasted: custom(
        '<svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor">' +
          '<g opacity="0.6"><circle cx="16" cy="16" r="8" /></g></svg>'
      ),
    })
    const svg = mountIcon({ name: 'pasted', size: '2x' }).find('svg.lucide')
    expect(svg.attributes('viewBox')).toBe('0 0 32 32')
    expect(svg.attributes('fill')).toBe('currentColor')
    expect(svg.attributes('width')).toBe('2em')
    expect(svg.attributes('height')).toBe('2em')
    expect(svg.find('g').attributes('opacity')).toBe('0.6')
    expect(svg.find('circle').attributes('r')).toBe('8')
  })

  it('throws on a malformed spec instead of rendering an empty path', () => {
    expect(() => custom({ viewBox: '0 0 24 24' })).toThrow(/expected SVG path string/)
  })

  // Report detail glyphs. `square-pen` must be the stock stroke icon: the
  // `lucide-square-pen` name in lucide-custom.js is a different, filled glyph.
  it.each([
    ['copy-plus', CopyPlus],
    ['chart-bar', ChartBar],
    ['square-pen', SquarePen],
  ])('registers %s as the stock Lucide glyph', (name, component) => {
    expect(lucideIcons[name]).toBe(component)
  })
})
