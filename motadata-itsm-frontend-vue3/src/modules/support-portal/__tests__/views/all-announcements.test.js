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

vi.mock('@/components/announcement/announcement-list.vue', () => ({
  default: { template: '<div class="announcement-list" />', props: ['fetchFn', 'backLink'] },
}))
vi.mock('@/modules/organization/announcement-api', () => ({
  getAnnouncementForRequesterApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((n) => ({ name: n || 'support-portal' })),
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))

import AllAnnouncements from '../../views/all-announcements.vue'

describe('AllAnnouncements', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(AllAnnouncements, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AnnouncementList: {
            template: '<div class="announcement-list" />',
            props: ['fetchFn', 'backLink'],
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
    expect(AllAnnouncements.name || AllAnnouncements.__name).toBe('AllAnnouncements')
  })
})
