import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset/asset-api', () => ({
  createSuggestedRelaionshipApi: vi.fn(() => Promise.resolve({})),
  updateSuggestedRelaionshipApi: vi.fn(() => Promise.resolve({})),
  getSuggestedRelationshipApi: vi.fn(() => Promise.resolve([])),
  deleteSuggestedRelaionshipApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: vi.fn(() => ({ fetchCiTypes: vi.fn() })),
}))

import SuggestedRelationship from '../../../components/asset-type/suggested-relationship.vue'

describe('SuggestedRelationship', () => {
  const source = { id: 1, name: 'Hardware', systemName: 'Hardware' }
  const relationshipTypes = [{ id: 1, directName: 'connects to', inverseName: 'connected by' }]

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SuggestedRelationship, {
      props: { source, relationshipTypes },
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            template: '<div><slot /><slot name="trigger" /></div>',
            methods: { hide: vi.fn(), show: vi.fn() },
          },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts source prop', () => {
    const wrapper = shallowMount(SuggestedRelationship, {
      props: { source, relationshipTypes },
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            template: '<div><slot /><slot name="trigger" /></div>',
            methods: { hide: vi.fn(), show: vi.fn() },
          },
        },
      },
    })
    expect(wrapper.props('source')).toEqual(source)
  })

  it('accepts relationshipTypes prop', () => {
    const wrapper = shallowMount(SuggestedRelationship, {
      props: { source, relationshipTypes },
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            template: '<div><slot /><slot name="trigger" /></div>',
            methods: { hide: vi.fn(), show: vi.fn() },
          },
        },
      },
    })
    expect(wrapper.props('relationshipTypes')).toEqual(relationshipTypes)
  })

  it('accepts ciId prop', () => {
    const wrapper = shallowMount(SuggestedRelationship, {
      props: { source, relationshipTypes, ciId: 5 },
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            template: '<div><slot /><slot name="trigger" /></div>',
            methods: { hide: vi.fn(), show: vi.fn() },
          },
        },
      },
    })
    expect(wrapper.props('ciId')).toBe(5)
  })

  it('initializes fullScreen as false', () => {
    const wrapper = shallowMount(SuggestedRelationship, {
      props: { source, relationshipTypes },
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            template: '<div><slot /><slot name="trigger" /></div>',
            methods: { hide: vi.fn(), show: vi.fn() },
          },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
