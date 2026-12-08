import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn(), successNotification: vi.fn() }),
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

import ProhibitedSoftwareRuleForm from '@/modules/asset-management/components/prohibited-software-rule/prohibited-software-rule-form.vue'

describe('ProhibitedSoftwareRuleForm', () => {
  const formData = { name: '', description: '', qualifications: { groups: [], operators: [] } }
  const supportData = { qualifications: [{ id: 1 }] }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ProhibitedSoftwareRuleForm, {
      props: { formData, supportData },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('qualificationOptions computed from supportData', () => {
    expect(wrapper.vm.qualificationOptions).toEqual([{ id: 1 }])
  })

  it('qualificationOptions returns empty when supportData empty', async () => {
    await wrapper.setProps({ supportData: {} })
    expect(wrapper.vm.qualificationOptions).toEqual([])
  })

  it('renders QualificationList', () => {
    expect(wrapper.findComponent({ name: 'QualificationList' }).exists()).toBe(true)
  })

  it('disabled defaults to false', () => {
    expect(wrapper.props('disabled')).toBe(false)
  })
})
