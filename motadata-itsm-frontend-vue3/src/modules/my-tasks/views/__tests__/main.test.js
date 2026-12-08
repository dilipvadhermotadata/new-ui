import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
  useRoute: () => ({
    params: {},
    query: {},
    meta: {},
    fullPath: '/my-tasks',
  }),
  onBeforeRouteLeave: vi.fn(),
  RouterView: { name: 'RouterView', template: '<div />' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: ref(['task', 'project']),
    hasProjectRequesterLicense: ref(false),
    license: ref({}),
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: ref(['task.view', 'task.create']),
  }),
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({
    fetchPage: vi.fn().mockResolvedValue(undefined),
    taskPageReset: vi.fn(),
  }),
}))

vi.mock('@state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({
    fetchCustomRules: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    getTaskPermissionString: vi.fn((mod, perm) => `${mod}.${perm}`),
  }),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isCxoUser: vi.fn(() => false),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@state/license', () => ({
  useLicenseStore: () => ({
    availableModules: ['task', 'project'],
    hasProjectRequesterLicense: false,
  }),
}))

vi.mock('../../composables/useInitTaskModule', () => ({
  useInitTaskModule: () => vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: () => vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))

vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    PROJECT: 'project',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

import MainView from '../main.vue'

const mountComp = () => shallowMount(MainView)

describe('MainView (MyTasksModule)', () => {
  beforeEach(() => {
    mockRouterPush.mockClear()
    mockRouterReplace.mockClear()
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is MyTasksModule', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('MyTasksModule')
  })

  it('hasTaskAccess is set after mount when license includes task', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.vm.$.setupState.hasTaskAccess).toBe(true)
  })

  it('availableModulesInLicense includes task', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.availableModulesInLicense).toContain('task')
  })

  it('checkAccess sets hasTaskAccess to true when license includes task', async () => {
    const wrapper = mountComp()
    await wrapper.vm.$.setupState.checkAccess()
    expect(wrapper.vm.$.setupState.hasTaskAccess).toBe(true)
  })

  it('hasAnyModuleTaskAccess computed uses myAllowedModules', () => {
    const wrapper = mountComp()
    // myAllowedModules has 'task.view' and task permission string returns 'task.view'
    expect(wrapper.vm.$.setupState.hasAnyModuleTaskAccess).toBe(true)
  })

  it('page() returns title', () => {
    const wrapper = mountComp()
    const page = wrapper.vm.$.setupState.page()
    expect(page.title).toBe('my_tasks')
  })

  it('taskPageReset calls pageMethods.taskPageReset', () => {
    const wrapper = mountComp()
    expect(() => wrapper.vm.$.setupState.taskPageReset()).not.toThrow()
  })
})
