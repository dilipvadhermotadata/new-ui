import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { setCurrentModule, routerReplace, leaveCallbacks, fetchCustomRules } = vi.hoisted(() => ({
  setCurrentModule: vi.fn(),
  routerReplace: vi.fn(),
  leaveCallbacks: [],
  fetchCustomRules: vi.fn(),
}))

const route = ref({ query: { type: 'request' }, fullPath: '/custom-rules?type=request' })

vi.mock('vue-router', () => ({
  useRoute: () => route.value,
  useRouter: () => ({ replace: routerReplace }),
  onBeforeRouteLeave: (cb) => leaveCallbacks.push(cb),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))

const allowedModules = ref([])
const availableModules = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules }),
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      mocks: { $route: route.value },
      stubs: { RouterView: { name: 'RouterView', template: '<div class="router-view" />' } },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    leaveCallbacks.length = 0
    allowedModules.value = []
    availableModules.value = ['request', 'change', 'release']
    route.value = { query: { type: 'request' }, fullPath: '/custom-rules?type=request' }
  })

  it('renders the FlotoModule wrapper', () => {
    expect(mountMain().find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    expect(mountMain().findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('registers custom-rules as the current module on mount', async () => {
    mountMain()
    await flushPromises()
    expect(setCurrentModule).toHaveBeenCalledWith('custom-rules')
  })

  it('does NOT redirect when route.query.type is allowed and licensed', () => {
    route.value = { query: { type: 'request' }, fullPath: '/custom-rules?type=request' }
    availableModules.value = ['request']
    mountMain()
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('redirects to 404 when route.query.type is missing', () => {
    route.value = { query: {}, fullPath: '/custom-rules' }
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when route.query.type is not in the allowed forms list', () => {
    route.value = { query: { type: 'unknown_module' }, fullPath: '/custom-rules?type=x' }
    availableModules.value = ['unknown_module']
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when type is allowed but not in license available modules', () => {
    route.value = { query: { type: 'project' }, fullPath: '/custom-rules?type=project' }
    availableModules.value = ['request']
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('always grants knowledge access (knowledge is always added to computedAvailableModules)', () => {
    route.value = { query: { type: 'knowledge' }, fullPath: '/custom-rules?type=knowledge' }
    availableModules.value = []
    mountMain()
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('grants asset access only when CMDB is in license', () => {
    route.value = { query: { type: 'asset' }, fullPath: '/custom-rules?type=asset' }
    availableModules.value = ['cmdb']
    mountMain()
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('blocks asset access when CMDB is not in license', () => {
    route.value = { query: { type: 'asset' }, fullPath: '/custom-rules?type=asset' }
    availableModules.value = []
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('registers an onBeforeRouteLeave hook', () => {
    mountMain()
    expect(leaveCallbacks).toHaveLength(1)
  })

  it('onBeforeRouteLeave calls fetchCustomRules with from.query.type and proceeds', () => {
    mountMain()
    const next = vi.fn()
    leaveCallbacks[0]({ query: {} }, { query: { type: 'request' } }, next)
    expect(fetchCustomRules).toHaveBeenCalledWith('request')
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('onBeforeRouteLeave proceeds without calling fetchCustomRules when no from.query.type', () => {
    mountMain()
    const next = vi.fn()
    leaveCallbacks[0]({ query: {} }, { query: {} }, next)
    expect(fetchCustomRules).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })
})
