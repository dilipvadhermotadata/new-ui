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
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({ ciTypes: { value: [] } })),
}))
vi.mock('@/modules/asset/components/relationship/graph-builder', () => ({
  default: vi.fn(() => ({ on: vi.fn(), destroy: vi.fn() })),
}))
vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
}))
vi.mock('../../../components/asset-type/graph-node.vue', () => ({
  default: { name: 'GraphNode', template: '<div />' },
}))

import SuggestedRelationshipGraph from '../../../components/asset-type/suggested-relationship-graph.vue'

describe('SuggestedRelationshipGraph', () => {
  const source = { id: 1, name: 'Hardware', systemName: 'Hardware' }
  const relationships = []
  const relationshipTypes = []

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SuggestedRelationshipGraph, {
      props: { source, relationships, relationshipTypes },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts source prop', () => {
    const wrapper = shallowMount(SuggestedRelationshipGraph, {
      props: { source, relationships, relationshipTypes },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('source')).toEqual(source)
  })

  it('accepts relationships prop', () => {
    const rels = [{ id: 1, relationTypeId: 10, destinationTypeId: 2, inverse: false, directName: 'parent', inverseName: 'child' }]
    const types = [{ id: 10, directName: 'parent', inverseName: 'child' }]
    const wrapper = shallowMount(SuggestedRelationshipGraph, {
      props: { source, relationships: rels, relationshipTypes: types },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('relationships')).toHaveLength(1)
  })

  it('accepts relationshipTypes prop', () => {
    const wrapper = shallowMount(SuggestedRelationshipGraph, {
      props: { source, relationships, relationshipTypes: [{ id: 1, directName: 'connects to' }] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('relationshipTypes')).toHaveLength(1)
  })
})
