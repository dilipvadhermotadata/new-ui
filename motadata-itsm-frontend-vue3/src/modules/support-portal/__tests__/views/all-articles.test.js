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

vi.mock('@/modules/knowledge/views/list.vue', () => ({
  default: {
    template: '<div class="knowledge-list" />',
    props: ['preDefinedKeyword', 'hiddenColumns'],
  },
}))

import AllArticles from '../../views/all-articles.vue'

describe('AllArticles', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    // all-articles.vue accesses window.history.state.keyword
    Object.defineProperty(window.history, 'state', {
      value: { keyword: '' },
      writable: true,
      configurable: true,
    })
    return shallowMount(AllArticles, {
      global: {
        plugins: [createPinia()],
        stubs: {
          KnowledgeList: {
            template: '<div class="knowledge-list" />',
            props: ['preDefinedKeyword', 'hiddenColumns'],
          },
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
    expect(AllArticles.name || AllArticles.__name).toBe('AllArticles')
  })
})
