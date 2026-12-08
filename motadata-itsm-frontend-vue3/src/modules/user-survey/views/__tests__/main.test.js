import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../composables/useInitSurveyModule', () => ({
  useInitSurveyModule: vi.fn(() => vi.fn()),
}))

const setCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule,
    getModuleRoute: vi.fn(),
  }),
}))

import Main from '../main.vue'

const FlotoModuleStub = {
  name: 'FlotoModule',
  template: '<div class="stub-FlotoModule"><slot /></div>',
}

const RouterViewStub = {
  name: 'RouterView',
  template: '<div class="stub-RouterView" />',
}

const mountMain = () =>
  mount(Main, {
    global: {
      mocks: { $route: { fullPath: '/user-survey' } },
      stubs: { FlotoModule: FlotoModuleStub, RouterView: RouterViewStub },
    },
  })

describe('UserSurveyMain (views/main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders the FlotoModule wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders a RouterView inside FlotoModule', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.stub-RouterView').exists()).toBe(true)
  })

  it('calls modulesStore.setCurrentModule with "user-survey" on setup', () => {
    mountMain()
    expect(setCurrentModule).toHaveBeenCalledWith('user-survey')
  })

  it('invokes useInitSurveyModule and runs the returned init function', async () => {
    const initFn = vi.fn()
    const { useInitSurveyModule } = await import('../../composables/useInitSurveyModule')
    useInitSurveyModule.mockReturnValueOnce(initFn)
    mountMain()
    expect(useInitSurveyModule).toHaveBeenCalled()
    expect(initFn).toHaveBeenCalled()
  })

  it('declares the component name UserSurveyMain', () => {
    expect(Main.name || Main.__name).toBe('UserSurveyMain')
  })
})
