/**
 * Improvement 42979 — Admin → Endpoint Scope detail page.
 * Covers: views/endpoint-scope-view.vue — reuses the shared endpoint detail
 * component and stays inside Admin (back link + post-delete redirect).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  getModuleRoute: vi.fn((moduleName, routeName, args) => ({
    name: `admin.${moduleName}.${routeName}`,
    ...args,
  })),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { id: 42 }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: mocks.getModuleRoute })),
}))
vi.mock('@constants', () => ({ default: { VULN_ENDPOINT_SCOPE: 'endpoint_scope' } }))
vi.mock('@modules/computer/components/detail.vue', () => ({
  default: {
    template: '<div />',
    name: 'ComputerDetail',
    props: ['moduleName', 'configType', 'resourceId', 'backLink', 'sidebarWidth', 'detailWidth'],
  },
}))

import EndpointScopeView from '../../views/endpoint-scope-view.vue'

const factory = () =>
  shallowMount(EndpointScopeView, {
    global: {
      plugins: [createPinia()],
      stubs: { FlotoFixedView: { name: 'FlotoFixedView', template: '<div><slot /></div>' } },
    },
  })

describe('EndpointScopeView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders the shared endpoint detail component', () => {
    expect(factory().findComponent({ name: 'ComputerDetail' }).exists()).toBe(true)
  })

  it('passes the route id through as the resource id', () => {
    const detail = factory().findComponent({ name: 'ComputerDetail' })
    expect(detail.props('resourceId')).toBe(42)
  })

  it('renders the endpoint scope flavour of the detail page', () => {
    const detail = factory().findComponent({ name: 'ComputerDetail' })
    expect(detail.props('moduleName')).toBe('endpoint_scope')
    expect(detail.props('configType')).toBe('endpoint_scope')
  })

  // Without an explicit back link the shared component falls back to the
  // /computer list, which would drop the user out of Admin.
  it('points the back link at the Endpoint Scopes tab in Admin', () => {
    const detail = factory().findComponent({ name: 'ComputerDetail' })
    expect(detail.props('backLink')).toEqual({
      name: 'admin.asset-management.endpoint-management',
      query: { tab: 'endpoint_scopes' },
    })
  })

  it('returns to the Endpoint Scopes tab after the endpoint is deleted', async () => {
    const wrapper = factory()
    await wrapper.findComponent({ name: 'ComputerDetail' }).vm.$emit('delete')
    expect(mocks.push).toHaveBeenCalledWith({
      name: 'admin.asset-management.endpoint-management',
      query: { tab: 'endpoint_scopes' },
    })
  })

  // The New Detail UI shell owns its own resizable sidebar, so the old
  // sidebar-width/detail-width column split no longer reaches the detail page.
  it('scopes the detail page to the endpoint-scope module', () => {
    const detail = factory().findComponent({ name: 'ComputerDetail' })
    expect(detail.props('moduleName')).toBe('endpoint_scope')
    expect(detail.props('configType')).toBe('endpoint_scope')
  })
})
