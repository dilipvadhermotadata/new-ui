/**
 * Test type: Component (shallow)
 * Covers: views/view.vue — CiView
 *  - renders the asset DetailView with the route's ciType / id / backLink
 *  - backLink resolves the cmdb list route for the current ciType
 *  - handleassetDeleted calls router.back()
 *  - owns no prev/next wiring — DetailHeaderV2 does that
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockBack, mockPush, mockGetModuleRoute, mockBusOn } = vi.hoisted(() => ({
  mockBack: vi.fn(),
  mockPush: vi.fn(),
  mockGetModuleRoute: vi.fn((mod, route, args) => ({
    name: route ? `${mod}.${route}` : mod,
    ...(args || {}),
  })),
  mockBusOn: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: mockPush, back: mockBack })),
  useRoute: vi.fn(() => ({
    params: { ciType: 'cmdb', id: '10' },
    query: {},
  })),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: mockGetModuleRoute })),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: mockBusOn, off: vi.fn() },
}))

vi.mock('@src/modules/asset/components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    props: ['useTransition', 'moduleName', 'resourceId', 'backLink'],
    emits: ['delete'],
    template: '<div class="stub-DetailView" />',
  },
}))

import CiView from '../view.vue'

describe('CiView (view.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const createWrapper = () => shallowMount(CiView)

  it('has the CiView component name', () => {
    expect(CiView.name).toBe('CiView')
  })

  it('renders the asset DetailView with the route ciType and id', () => {
    const detail = createWrapper().findComponent({ name: 'DetailView' })
    expect(detail.exists()).toBe(true)
    expect(detail.props('moduleName')).toBe('cmdb')
    expect(detail.props('resourceId')).toBe('10')
    expect(detail.props('useTransition')).toBe(true)
  })

  it('backLink resolves the cmdb list route for the current ciType', async () => {
    const wrapper = createWrapper()
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('cmdb', '', {
      params: { ciType: 'cmdb' },
    })
    expect(wrapper.findComponent({ name: 'DetailView' }).props('backLink')).toEqual({
      name: 'cmdb',
      params: { ciType: 'cmdb' },
    })
  })

  it('goes back when the DetailView emits delete', async () => {
    const wrapper = createWrapper()
    wrapper.findComponent({ name: 'DetailView' }).vm.$emit('delete')
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  it('registers no prev/next keyboard listeners of its own', () => {
    createWrapper()
    expect(mockBusOn).not.toHaveBeenCalled()
  })
})
