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

import AttributeTableRow from '@/modules/asset-management/components/manage-baseline/baseline-detail/attribute-table-row.vue'

describe('AttributeTableRow', () => {
  const resource = { id: 1, rules: [] }
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AttributeTableRow, {
      props: { resource, disabled: false },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required resource prop', () => {
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('disabled defaults to false', () => {
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('renders BaselineAttributeComponent', () => {
    expect(wrapper.findComponent({ name: 'BaselineAttributeComponent' }).exists()).toBe(true)
  })
})
