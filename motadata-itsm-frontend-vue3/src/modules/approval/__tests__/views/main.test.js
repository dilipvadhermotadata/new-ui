import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const mockRoute = vi.hoisted(() => ({
  fullPath: '/approval-workflow',
  params: {},
  query: {},
}))

const mockRouter = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
  RouterView: { name: 'RouterView', template: '<div class="stub-RouterView" />' },
}))

const myAllowedModulesRef = ref([])
const availableModulesRef = ref([])
const setCurrentModuleMock = vi.fn()

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: setCurrentModuleMock }),
}))

import Main from '../../views/main.vue'

const mountMain = () =>
  mount(Main, {
    global: {
      mocks: {
        $route: mockRoute,
      },
      stubs: {
        FlotoModule: { template: '<div class="stub-FlotoModule"><slot /></div>' },
        RouterView: { template: '<div class="stub-RouterView" />' },
      },
    },
  })

describe('approval main view (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModulesRef.value = []
    availableModulesRef.value = []
    mockRoute.params = {}
    mockRoute.query = {}
  })

  it('always sets current module to "approval"', () => {
    availableModulesRef.value = ['request']
    myAllowedModulesRef.value = ['admin.automation']
    mountMain()
    expect(setCurrentModuleMock).toHaveBeenCalledWith('approval')
  })

  it('redirects to upgrade-plan when no relevant license and no parentId', () => {
    availableModulesRef.value = ['knowledge']
    mountMain()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  // parentId travels in the query, not params: the edit path has no :parentId segment,
  // so vue-router 4 discards it from params (TFS-44027).
  it('skips upgrade-plan redirect when parentId present even without license', () => {
    availableModulesRef.value = []
    myAllowedModulesRef.value = ['admin.service_catalog']
    mockRoute.query = { parentId: 5 }
    mountMain()
    expect(mockRouter.replace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when admin.automation permission missing and no parentId', () => {
    availableModulesRef.value = ['request']
    myAllowedModulesRef.value = []
    mountMain()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when admin.service_catalog permission missing and parentId set', () => {
    availableModulesRef.value = ['request']
    myAllowedModulesRef.value = ['admin.automation']
    mockRoute.query = { parentId: 9 }
    mountMain()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  // THE BUG (TFS-44027): a technician whose role grants only Manage Service Catalog was
  // bounced to 404 when editing a service-catalog approval workflow — parentId never
  // survived the trip, so the guard fell through to its admin.automation branch.
  it('grants access to a Manage-Service-Catalog-only technician when parentId is present', async () => {
    availableModulesRef.value = []
    myAllowedModulesRef.value = ['admin.service_catalog']
    mockRoute.query = { parentId: 42 }
    const wrapper = mountMain()
    await flushPromises()
    expect(mockRouter.replace).not.toHaveBeenCalled()
    expect(wrapper.find('.stub-RouterView').exists()).toBe(true)
  })

  it('renders RouterView when permissions and license pass', async () => {
    availableModulesRef.value = ['request']
    myAllowedModulesRef.value = ['admin.automation']
    const wrapper = mountMain()
    await flushPromises()
    expect(mockRouter.replace).not.toHaveBeenCalled()
    expect(wrapper.find('.stub-RouterView').exists()).toBe(true)
  })

  it.each([
    ['request', ['admin.automation']],
    ['asset', ['admin.automation']],
    ['cmdb', ['admin.automation']],
  ])('grants access when license has %s and admin.automation permission', (lic, perms) => {
    availableModulesRef.value = [lic]
    myAllowedModulesRef.value = perms
    mountMain()
    expect(mockRouter.replace).not.toHaveBeenCalled()
  })
})
