import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, nextTick, h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const routeMock = vi.hoisted(() => ({ route: null }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => routeMock.route,
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/asset-management/views/endpoints-scope.vue', () => ({
  default: { template: '<div />', name: 'EndpointScopes' },
}))
vi.mock('@/modules/asset-management/views/endpoint-scope-policy.vue', () => ({
  default: { template: '<div />', name: 'ScopePolicies' },
}))
vi.mock('@/modules/asset-management/components/endpoint-management/endpoint-audit.vue', () => ({
  default: { template: '<div />', name: 'EndpointAudit' },
}))

import EndpointManagement from '../../views/endpoint-management.vue'

describe('EndpointManagement view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    routeMock.route = reactive({ params: {}, query: {}, meta: {}, name: 'test-route' })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EndpointManagement, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes currentTab as endpoint_scopes', () => {
    const wrapper = shallowMount(EndpointManagement, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('endpoint_scopes')
  })

  it('currentTab can be changed', () => {
    const wrapper = shallowMount(EndpointManagement, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.currentTab = 'scope_policies'
    expect(wrapper.vm.currentTab).toBe('scope_policies')
  })
})

describe('EndpointManagement tabs and header', () => {
  const stubs = {
    AdminPage: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    FlotoFixedView: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    FlotoScrollView: {
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MTab: {
      name: 'MTab',
      props: ['activeKey'],
      emits: ['update:activeKey'],
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    MTabPane: {
      name: 'MTabPane',
      render() {
        return h('section', this.$slots.default?.())
      },
    },
  }
  const mountIt = (setHeader) =>
    mount(EndpointManagement, {
      global: {
        plugins: [createPinia()],
        stubs,
        provide: setHeader ? { setAdminPageHeader: setHeader } : {},
      },
    })

  beforeEach(() => {
    routeMock.route = reactive({ params: {}, query: {}, meta: {}, name: 'test-route' })
  })

  it('renders only the active tab content', async () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'EndpointScopes' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'ScopePolicies' }).exists()).toBe(false)
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'scope_policies')
    await nextTick()
    expect(w.findComponent({ name: 'ScopePolicies' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'EndpointScopes' }).exists()).toBe(false)
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'endpoint_audit')
    await nextTick()
    expect(w.findComponent({ name: 'EndpointAudit' }).exists()).toBe(true)
  })

  it('starts on the tab from the route query and follows later query changes', async () => {
    routeMock.route.query.tab = 'endpoint_audit'
    const w = mountIt()
    expect(w.vm.currentTab).toBe('endpoint_audit')
    routeMock.route.query.tab = 'scope_policies'
    await nextTick()
    expect(w.vm.currentTab).toBe('scope_policies')
    routeMock.route.query.tab = undefined
    await nextTick()
    expect(w.vm.currentTab).toBe('scope_policies')
  })

  it('pushes the active tab header to the admin shell', async () => {
    const setHeader = vi.fn()
    const w = mountIt(setHeader)
    expect(setHeader).toHaveBeenLastCalledWith({
      title: 'endpoint_scopes',
      description: 'endpoint_scopes_description',
    })
    w.vm.currentTab = 'endpoint_audit'
    await nextTick()
    expect(setHeader).toHaveBeenLastCalledWith({
      title: 'endpoint_audit',
      description: 'endpoint_audit_description',
    })
  })
})
