import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockRouterBack = vi.fn()
const mockRouterPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ back: mockRouterBack, push: mockRouterPush, replace: vi.fn() }),
  useRoute: () => ({
    params: { id: '10' },
    query: {},
    meta: {},
    fullPath: '/my-tasks/10',
  }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task' },
}))

import ViewPage from '../view.vue'

const mountComp = () => shallowMount(ViewPage)

describe('ViewPage (TaskView)', () => {
  beforeEach(() => {
    mockRouterBack.mockClear()
    mockRouterPush.mockClear()
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is TaskView', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('TaskView')
  })

  it('handleTicketDeleted calls router.back()', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleTicketDeleted()
    expect(mockRouterBack).toHaveBeenCalled()
  })

  it('route params id is available', () => {
    const wrapper = mountComp()
    // The view uses route.params.id to pass to DetailView
    expect(wrapper.vm.$.setupState.route.params.id).toBe('10')
  })

  it('renders root element', () => {
    const wrapper = mountComp()
    // The component renders FlotoFixedView as a root element (global component, not stubbed by name)
    expect(wrapper.element).toBeTruthy()
  })
})
