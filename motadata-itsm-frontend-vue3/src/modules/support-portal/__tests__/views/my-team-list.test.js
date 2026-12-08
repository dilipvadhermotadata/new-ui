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

vi.mock('@/modules/my-team/views/list.vue', () => ({
  default: { template: '<div class="my-team" />', props: ['viewRouteName'] },
}))

import MyTeamList from '../../views/my-team-list.vue'

describe('MyTeamList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyTeamList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          MyTeam: { template: '<div class="my-team" />', props: ['viewRouteName'] },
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
    expect(MyTeamList.name || MyTeamList.__name).toBe('MyTeamList')
  })
})
