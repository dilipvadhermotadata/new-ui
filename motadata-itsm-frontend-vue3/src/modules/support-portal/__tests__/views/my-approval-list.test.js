import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@modules/my-approval/views/list.vue', () => ({
  default: { template: '<div class="my-approval" />', props: ['viewRouteName'] },
}))

import MyApprovalList from '../../views/my-approval-list.vue'

describe('MyApprovalList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyApprovalList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          MyApproval: { template: '<div class="my-approval" />', props: ['viewRouteName'] },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(MyApprovalList.name || MyApprovalList.__name).toBe('MyApprovalList')
  })
})
