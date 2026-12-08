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
vi.mock('@/utils/id', () => ({
  generateId: () => 'mock-id',
}))
vi.mock('@/data/ai-bot', () => ({
  brainTypeConstants: {},
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
}))

import SvgLine from '../svg-line.vue'

function createWrapper(points = []) {
  return shallowMount(SvgLine, {
    props: { points },
  })
}

describe('SvgLine (svg-line.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders a path element', () => {
    const wrapper = createWrapper([
      [0, 100],
      [200, 300],
    ])
    expect(wrapper.find('path').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(SvgLine.name || SvgLine.__name).toMatch(/SvgLine/i)
  })

  it('generates a valid SVG path d attribute', () => {
    const wrapper = createWrapper([
      [0, 100],
      [200, 300],
    ])
    const d = wrapper.find('path').attributes('d')
    expect(d).toContain('M ')
    expect(d).toContain('C ')
  })

  it('sets fill to none', () => {
    const wrapper = createWrapper([
      [0, 100],
      [200, 300],
    ])
    expect(wrapper.find('path').attributes('fill')).toBe('none')
  })

  it('sets stroke color', () => {
    const wrapper = createWrapper([
      [0, 100],
      [200, 300],
    ])
    expect(wrapper.find('path').attributes('stroke')).toBe('#DEE5ED')
  })

  it('handles empty points gracefully', () => {
    const wrapper = createWrapper([])
    const d = wrapper.find('path').attributes('d')
    expect(d).toBeDefined()
  })
})
