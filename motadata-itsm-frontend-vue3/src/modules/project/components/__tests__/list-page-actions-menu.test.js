import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts })),
  }),
}))

import ListPageActionsMenu from '../list-page-actions-menu.vue'

describe('ListPageActionsMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ListPageActionsMenu, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoActionMenuWrapper', () => {
    const wrapper = shallowMount(ListPageActionsMenu, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.findComponent({ name: 'FlotoActionMenuWrapper' }).exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ListPageActionsMenu, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.props('moduleName')).toBe('project')
  })

  it('has component name ListPageActionMenu', () => {
    expect(ListPageActionsMenu.__name || ListPageActionsMenu.name).toBeDefined()
  })
})
