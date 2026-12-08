/**
 * Test type: Component
 * Covers: modules/user-survey/views/view.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const routerBack = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ back: routerBack }),
  useRoute: () => ({ params: { id: 7 } }),
}))
vi.mock('@constants', () => ({ default: { USER_SURVEY: 'user_survey' } }))

const { busOn } = vi.hoisted(() => ({ busOn: vi.fn() }))
vi.mock('@/utils/emitter', () => ({ default: { on: busOn, off: vi.fn(), emit: vi.fn() } }))

vi.mock('@/modules/user-survey/components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    props: ['useTransition', 'moduleName', 'resourceId'],
    emits: ['delete'],
    template: '<button class="stub-DetailView" @click="$emit(\'delete\')" />',
  },
}))

import View from '../view.vue'

const mountView = () =>
  mount(View, {
    global: { stubs: { FlotoFixedView: { template: '<div><slot /></div>' } } },
  })

describe('UserSurveyView (views/view.vue)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the survey detail for the route id', () => {
    const detail = mountView().findComponent({ name: 'DetailView' })
    expect(detail.props()).toMatchObject({
      useTransition: true,
      moduleName: 'user_survey',
      resourceId: 7,
    })
  })

  it('goes back once the survey is archived', async () => {
    await mountView().find('.stub-DetailView').trigger('click')
    expect(routerBack).toHaveBeenCalledTimes(1)
  })

  // The V2 header owns prev/next and the shortcut; a second listener would double-navigate.
  it('registers no next/previous shortcut of its own', () => {
    mountView()
    expect(busOn).not.toHaveBeenCalled()
  })
})
