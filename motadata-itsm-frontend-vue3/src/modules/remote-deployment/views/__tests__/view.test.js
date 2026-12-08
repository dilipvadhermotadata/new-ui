import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { routerBack, busOn, busOff } = vi.hoisted(() => ({
  routerBack: vi.fn(),
  busOn: vi.fn(),
  busOff: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { configType: 'patch_remote_deployment', id: '5' } }),
  useRouter: () => ({ back: routerBack }),
}))
vi.mock('@/utils/emitter', () => ({
  default: { on: busOn, off: busOff },
}))
vi.mock('@/modules/remote-deployment/components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    template: '<div class="stub-DetailView" />',
    // isPage must be typed like the real component declares it, otherwise the
    // bare `is-page` attribute resolves to '' instead of true.
    props: {
      useTransition: Boolean,
      moduleName: String,
      resourceId: [String, Number],
      isPage: { type: Boolean, default: true },
    },
    emits: ['delete'],
  },
}))

import ViewPage from '../view.vue'

describe('views/view.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountView = () =>
    mount(ViewPage, {
      global: {
        mocks: { $route: { params: { configType: 'patch_remote_deployment', id: '5' } } },
      },
    })

  it('renders DetailView with module name and resource id from route', () => {
    const w = mountView()
    const detail = w.findComponent({ name: 'DetailView' })
    expect(detail.exists()).toBe(true)
    expect(detail.props('moduleName')).toBe('patch_remote_deployment')
    expect(detail.props('resourceId')).toBe('5')
  })

  it('renders the detail as a full page, so it keeps its back button', () => {
    const w = mountView()
    expect(w.findComponent({ name: 'DetailView' }).props('isPage')).toBe(true)
  })

  it('handleDeploymentDeleted calls router.back()', async () => {
    const w = mountView()
    await w.findComponent({ name: 'DetailView' }).vm.$emit('delete')
    expect(routerBack).toHaveBeenCalled()
  })

  // Prev/next navigation moved into the shared detail-header-v2.vue with the
  // New Detail UI shell. A listener here too would double-fire every shortcut.
  it('registers no next-page/previous-page Bus listeners of its own', () => {
    const w = mountView()
    expect(busOn.mock.calls.map((c) => c[0])).not.toContain('next-page')
    expect(busOn.mock.calls.map((c) => c[0])).not.toContain('previous-page')
    w.unmount()
  })
})
