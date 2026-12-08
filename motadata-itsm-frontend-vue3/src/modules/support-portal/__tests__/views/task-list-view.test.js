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

vi.mock('../../views/task-list.vue', () => ({
  default: { template: '<div class="task-list" />' },
}))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { template: '<div><slot /></div>', props: ['moduleName'] },
}))
vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    PROJECT: 'project',
    REQUEST: 'request',
    CHANGE: 'change',
  },
}))

import TaskListView from '../../views/task-list-view.vue'

describe('TaskListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(TaskListView, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FormRulesProvider: { template: '<div><slot /></div>', props: ['moduleName'] },
          TaskList: { template: '<div class="task-list" />' },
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
    expect(TaskListView.name || TaskListView.__name).toBe('TaskListView')
  })
})
