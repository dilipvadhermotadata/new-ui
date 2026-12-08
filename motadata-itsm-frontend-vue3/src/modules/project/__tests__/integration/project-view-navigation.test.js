/**
 * Integration: Project View Navigation
 *
 * Real units: views/view.vue + utils/emitter (event bus)
 * Boundary mocked: router, stores, DetailView child
 * Contracts verified:
 *   1. No page-level next/previous Bus listeners (DetailHeaderV2 owns them)
 *   2. Deleting the record routes back to the list
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const routerReplaceSpy = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '5' }, fullPath: '/project/5' }),
  useRouter: () => ({ replace: routerReplaceSpy, push: vi.fn() }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((_mod, route, opts) => ({
      name: `project.${route || 'list'}`,
      ...(opts || {}),
    })),
  }),
}))
vi.mock('@/state/page', () => ({
  usePageComputed: () => ({
    projectNextItemId: vi.fn(() => '6'),
    projectPreviousItemId: vi.fn(() => '4'),
  }),
}))
vi.mock('@/utils/emitter', () => ({
  default: {
    on: vi.fn(),
    off: vi.fn(),
  },
}))
vi.mock('../../components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    props: ['moduleName', 'resourceId', 'sidebarWidth', 'detailWidth', 'useTransition'],
    emits: ['delete'],
    template: '<div />',
  },
}))

import ViewPage from '../../views/view.vue'
import Bus from '@/utils/emitter'

const globalStubs = {
  FlotoLink: {
    name: 'FlotoLink',
    props: ['to'],
    template: '<a><slot /></a>',
    methods: { go: vi.fn() },
  },
}

const mountView = () => mount(ViewPage, { global: { stubs: globalStubs } })

describe('Project View Navigation (Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  // DetailHeaderV2 already listens for the next/previous shortcut; a page-level
  // listener on top of it would navigate twice per keypress.
  it('leaves next/previous navigation to the shared header', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(Bus.on).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(Bus.off).not.toHaveBeenCalled()
  })

  it('routes back to the project list after delete', async () => {
    const wrapper = mountView()
    await flushPromises()
    wrapper.findComponent({ name: 'DetailView' }).vm.$emit('delete')
    expect(routerReplaceSpy).toHaveBeenCalledWith({ name: 'project.list' })
  })
})
