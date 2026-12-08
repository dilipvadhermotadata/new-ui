import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import BoxNode from '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue'

describe('BoxNode', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BoxNode, {
      props: { title: 'Total Assets', count: 42, shadow: true },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('title prop is accepted', () => {
    expect(wrapper.props('title')).toBe('Total Assets')
  })

  it('count prop is accepted', () => {
    expect(wrapper.props('count')).toBe(42)
  })

  it('shadow prop defaults to true', () => {
    const w = shallowMount(BoxNode, {
      props: { title: 'Test' },
      global: { plugins: [createPinia()] },
    })
    expect(w.props('shadow')).toBe(true)
  })

  it('defaults to the bordered card variant', () => {
    expect(wrapper.props('variant')).toBe('card')
    expect(wrapper.find('.overview-tile').exists()).toBe(false)
  })

  // `tile` is the new detail UI's flat stat block (Meter tab, Overview cards).
  // Styling lives in .overview-tile, so this asserts the markup wires to it.
  it('renders the flat tile markup and no MCard when variant is tile', () => {
    const w = shallowMount(BoxNode, {
      props: { title: 'Total Usage', count: '2h 30m', variant: 'tile' },
      global: {
        plugins: [createPinia()],
        stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' } },
      },
    })
    expect(w.find('.overview-tile').exists()).toBe(true)
    expect(w.find('.overview-tile-label').text()).toBe('Total Usage')
    expect(w.find('.overview-tile-value').text()).toBe('2h 30m')
    expect(w.findComponent({ name: 'MCard' }).exists()).toBe(false)
  })

  it('rejects a variant it does not render', () => {
    const { validator } = BoxNode.props.variant
    expect(validator('tile')).toBe(true)
    expect(validator('card')).toBe(true)
    expect(validator('flat')).toBe(false)
  })

  it('count defaults to 0', () => {
    const w = shallowMount(BoxNode, {
      props: { title: 'Test' },
      global: { plugins: [createPinia()] },
    })
    expect(w.props('count')).toBe(0)
  })
})
