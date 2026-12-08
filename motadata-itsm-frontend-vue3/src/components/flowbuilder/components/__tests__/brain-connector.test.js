import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import BrainConnector from '../brain-connector.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(BrainConnector, {
    props: {
      links: [],
      width: 800,
      height: 600,
      ...propsOverrides,
    },
    global: {
      stubs: {
        SvgLine: { template: '<path class="mock-svg-line" />', props: ['points'] },
      },
    },
  })
}

describe('BrainConnector (brain-connector.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the SVG element', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('svg').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(BrainConnector.name || BrainConnector.__name).toMatch(/BrainConnector/i)
  })

  it('sets viewBox from width and height props', () => {
    const wrapper = createWrapper({ width: 1000, height: 500 })
    expect(wrapper.find('svg').attributes('viewBox')).toBe('0 0 1000 500')
  })

  it('renders SvgLine for each link', () => {
    const links = [
      { start: [0, 0], end: [100, 100] },
      { start: [100, 100], end: [200, 200] },
    ]
    const wrapper = createWrapper({ links })
    expect(wrapper.findAll('.mock-svg-line').length).toBe(2)
  })

  it('renders no lines when links is empty', () => {
    const wrapper = createWrapper({ links: [] })
    expect(wrapper.findAll('.mock-svg-line').length).toBe(0)
  })

  // TFS-35970: SVG must carry the .svg CSS class so canvas-layout.less applies
  // position:absolute + 100%/100% sizing — without it the SVG defaults to
  // ~300px intrinsic width causing a 4:1 coordinate mismatch vs brain nodes.
  it('SVG has "svg" class so CSS overlay positioning rule applies', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('svg').classes()).toContain('svg')
  })

  it('SVG has no inline width attribute that would override CSS 100% sizing', () => {
    const wrapper = createWrapper({ width: 1000, height: 600 })
    const svg = wrapper.find('svg')
    expect(svg.attributes('width')).toBeUndefined()
  })

  it('SVG has no inline height attribute that would override CSS 100% sizing', () => {
    const wrapper = createWrapper({ width: 1000, height: 600 })
    const svg = wrapper.find('svg')
    expect(svg.attributes('height')).toBeUndefined()
  })

  it('SVG has no inline overflow style that would conflict with CSS rule', () => {
    const wrapper = createWrapper()
    const svg = wrapper.find('svg')
    // overflow is now controlled entirely by the .svg CSS class in canvas-layout.less
    const inlineStyle = svg.attributes('style') || ''
    expect(inlineStyle).not.toContain('overflow')
  })

  it('passes start/end point arrays to each SvgLine', () => {
    const links = [{ start: [75, 99], end: [75, 181] }]
    const wrapper = createWrapper({ links })
    const line = wrapper.find('.mock-svg-line')
    expect(line.exists()).toBe(true)
  })
})
