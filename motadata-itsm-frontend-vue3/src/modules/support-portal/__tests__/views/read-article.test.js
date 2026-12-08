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
  useRoute: () => ({ params: { id: '42' }, query: {}, meta: {}, name: '' }),
}))

vi.mock('@/modules/knowledge/views/read.vue', () => ({
  default: { template: '<div class="read-view" />', props: ['id', 'backLink'] },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((n) => ({ name: n })),
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))

import ReadArticle from '../../views/read-article.vue'

describe('ReadArticle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(ReadArticle, {
      global: {
        plugins: [createPinia()],
        stubs: {
          Read: { template: '<div class="read-view" />', props: ['id', 'backLink'] },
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
    expect(ReadArticle.name || ReadArticle.__name).toBe('ReadArticle')
  })
})
