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

import BulkUpdateErrorDrawer from '@/modules/asset-management/components/prohibited-software-rule/bulk-update-error-drawer.vue'

describe('BulkUpdateErrorDrawer (prohibited-software-rule)', () => {
  const errors = [{ id: 1, name: 'SW1', subject: 'Software 1', message: 'Error msg' }]

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { errors, moduleName: 'software_rules' },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts errors prop', () => {
    expect(wrapper.props('errors')).toEqual(errors)
  })

  it('isOpen starts false', () => {
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('renders FlotoDrawer', () => {
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(true)
  })

  it('isOpen state can be set to true', () => {
    wrapper.vm.isOpen = true
    expect(wrapper.vm.isOpen).toBe(true)
  })
})
