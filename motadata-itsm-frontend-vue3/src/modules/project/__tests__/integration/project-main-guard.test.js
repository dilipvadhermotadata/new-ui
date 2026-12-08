/**
 * Integration: Project Module Main Guard
 *
 * Real units: views/main.vue + composables/useInitProjectModule.js
 * Boundary mocked: router, license/preference stores
 * Contracts verified:
 *   1. Redirects to upgrade-plan when PROJECT license missing
 *   2. Redirects to 404 when PROJECT not in allowed modules
 *   3. Calls initProjectModule when licensed and permitted
 *   4. Calls setCurrentModule('project') on mount
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const routerReplaceSpy = vi.fn()
const setCurrentModuleSpy = vi.fn()
const initProjectModuleSpy = vi.fn().mockResolvedValue()

const availableModulesRef = ref(['project'])
const myAllowedModulesRef = ref(['project'])

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/project', params: {} }),
  useRouter: () => ({ replace: routerReplaceSpy, push: vi.fn() }),
  onBeforeRouteLeave: vi.fn(),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: setCurrentModuleSpy,
    getModuleRoute: vi.fn(),
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({ projectPageReset: vi.fn() }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ noteRules: ref([]) }),
}))
vi.mock('../../composables/useInitProjectModule', () => ({
  useInitProjectModule: () => initProjectModuleSpy,
}))

import MainView from '../../views/main.vue'

const mountMain = () =>
  mount(MainView, {
    global: {
      stubs: {
        RouterView: { name: 'RouterView', template: '<div />' },
      },
    },
  })

describe('Project Main Guard (Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['project']
    myAllowedModulesRef.value = ['project']
  })

  it('calls setCurrentModule("project") on mount', async () => {
    mountMain()
    await flushPromises()
    expect(setCurrentModuleSpy).toHaveBeenCalledWith('project')
  })

  it('calls initProjectModule when licensed and permitted', async () => {
    mountMain()
    await flushPromises()
    expect(initProjectModuleSpy).toHaveBeenCalled()
    expect(routerReplaceSpy).not.toHaveBeenCalled()
  })

  it('redirects to upgrade-plan when PROJECT license missing', async () => {
    availableModulesRef.value = []
    mountMain()
    await flushPromises()
    expect(routerReplaceSpy).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    expect(initProjectModuleSpy).not.toHaveBeenCalled()
  })

  it('redirects to 404 when PROJECT not in allowed modules', async () => {
    myAllowedModulesRef.value = []
    mountMain()
    await flushPromises()
    expect(routerReplaceSpy).toHaveBeenCalledWith({ name: '404' })
    expect(initProjectModuleSpy).not.toHaveBeenCalled()
  })
})
