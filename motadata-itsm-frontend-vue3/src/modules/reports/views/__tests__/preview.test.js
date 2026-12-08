import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(),
  useRouter: vi.fn(),
}))

vi.mock('../../components/detail.vue', () => ({
  default: {
    name: 'ReportDetail',
    // Declared so they arrive as props rather than falling through to attrs.
    props: ['moduleName', 'resourceId', 'useTransition'],
    emits: ['delete'],
    template: '<div class="stub-ReportDetail" />',
  },
}))

import PreviewView from '../preview.vue'
import { useRoute, useRouter } from 'vue-router'

describe('ReportPreview (preview.vue route entry)', () => {
  let routerMock

  beforeEach(() => {
    vi.clearAllMocks()
    routerMock = { push: vi.fn(), replace: vi.fn(), back: vi.fn() }
    useRouter.mockReturnValue(routerMock)
    useRoute.mockReturnValue({ params: { moduleName: 'request', id: '10' } })
  })

  function mountView() {
    return shallowMount(PreviewView, {
      // The root FlotoFixedView is global; the default stub would swallow the
      // slot holding the detail.
      global: { stubs: { FlotoFixedView: { template: '<div><slot /></div>' } } },
    })
  }

  // shallowMount names the stub after the local import, not the component's own
  // `name` option.
  const findDetail = (wrapper) => wrapper.findComponent({ name: 'DetailView' })

  it('hands the route params to the detail orchestrator', () => {
    const detail = findDetail(mountView())
    expect(detail.props('moduleName')).toBe('request')
    expect(detail.props('resourceId')).toBe('10')
  })

  it('returns to the list, on that module, once the report is deleted', () => {
    findDetail(mountView()).vm.$emit('delete')
    expect(routerMock.replace).toHaveBeenCalledWith({
      path: '/reports',
      query: { selectedModule: 'request' },
    })
  })

  // Prev/next, the Bus listeners and the copy-link all belong to the shared
  // DetailHeaderV2 now — a second listener here would double-fire navigation.
  it('carries no navigation state of its own', () => {
    const vm = mountView().vm
    expect(vm.nextId).toBeUndefined()
    expect(vm.previousId).toBeUndefined()
    expect(vm.gotoNext).toBeUndefined()
  })
})
