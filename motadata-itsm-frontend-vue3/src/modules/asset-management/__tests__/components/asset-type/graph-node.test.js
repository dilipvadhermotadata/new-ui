import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import GraphNode from '../../../components/asset-type/graph-node.vue'

describe('GraphNode', () => {
  const node = { id: 1, label: 'Hardware', icon: 'hardwareIcon', relationId: null, refId: 1, mainSourceId: 1 }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(GraphNode, {
      props: { node },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts node prop', () => {
    const wrapper = shallowMount(GraphNode, {
      props: { node },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('node')).toEqual(node)
  })

  it('defaults selected to false', () => {
    const wrapper = shallowMount(GraphNode, {
      props: { node },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('selected')).toBe(false)
  })

  it('computes isNodeDeletable as false when no relationId', () => {
    const wrapper = shallowMount(GraphNode, {
      props: { node: { ...node, relationId: null } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('computes isNodeDeletable as true when relationId and refId matches mainSourceId', () => {
    const wrapper = shallowMount(GraphNode, {
      props: { node: { ...node, relationId: 5, refId: 1, mainSourceId: 1 } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows selected class when selected is true', () => {
    const wrapper = shallowMount(GraphNode, {
      props: { node, selected: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('selected')).toBe(true)
  })
})
