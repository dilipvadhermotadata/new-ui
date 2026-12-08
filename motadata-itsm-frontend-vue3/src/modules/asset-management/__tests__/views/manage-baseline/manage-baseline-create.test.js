import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'manage-baseline' })) })),
}))
vi.mock('../../components/manage-baseline/baseline-form.vue', () => ({ default: { template: '<div />', name: 'BaselineForm' } }), { virtual: true })
vi.mock('../../api/manage-baseline-api', () => ({
  createManageBaselineApi: vi.fn(() => Promise.resolve()),
}), { virtual: true })

import ManageBaselineCreate from '../../../views/manage-baseline/manage-baseline-create.vue'

describe('ManageBaselineCreate view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ManageBaselineCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(ManageBaselineCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultBaseline has qualifications structure', () => {
    const wrapper = shallowMount(ManageBaselineCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultBaseline.qualifications.groups).toEqual([])
  })

  it('submitForm calls formRef.submit', () => {
    const wrapper = shallowMount(ManageBaselineCreate, {
      global: { plugins: [createPinia()] },
    })
    const submitMock = vi.fn()
    wrapper.vm.formRef = { submit: submitMock }
    wrapper.vm.submitForm()
    expect(submitMock).toHaveBeenCalled()
  })
})
