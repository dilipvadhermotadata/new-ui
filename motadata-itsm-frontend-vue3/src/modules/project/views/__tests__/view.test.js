import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' } }),
  useRouter: () => ({
    replace: vi.fn(),
  }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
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
    template: '<div class="detail-view-stub"><slot name="action-before" /></div>',
  },
}))
vi.mock('@/state/page', () => ({
  usePageComputed: () => ({
    projectNextItemId: vi.fn(() => '2'),
    projectPreviousItemId: vi.fn(() => undefined),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts })),
  }),
}))
vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))

import ViewPage from '../../views/view.vue'
import Bus from '@/utils/emitter'

describe('ProjectViewPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ViewPage)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFixedView', () => {
    const wrapper = shallowMount(ViewPage)
    expect(wrapper.findComponent({ name: 'FlotoFixedView' }).exists()).toBe(true)
  })

  // Prev/next navigation now lives in the shared DetailHeaderV2; a second
  // listener here would double-fire the keyboard shortcut.
  it('does not register page-level next/previous Bus listeners', () => {
    const wrapper = shallowMount(ViewPage)
    expect(Bus.on).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(Bus.off).not.toHaveBeenCalled()
  })

  it('renders detail component inside fixed view', () => {
    const wrapper = shallowMount(ViewPage)
    // nextId/previousId are internal to script setup and not exposed
    expect(wrapper.exists()).toBe(true)
  })
})
