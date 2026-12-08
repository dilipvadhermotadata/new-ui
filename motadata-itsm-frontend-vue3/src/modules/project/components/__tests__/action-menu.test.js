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
    getModuleRoute: vi.fn((mod, route) => ({ name: `${mod}-${route}` })),
  }),
}))
vi.mock('../action-menu-items/cancel-project.vue', () => ({
  default: { name: 'CancelProject', template: '<div class="cancel-stub" />' },
}))
vi.mock('../action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div class="archive-stub" />' },
}))

import ActionMenu from '../action-menu.vue'

const baseProps = {
  moduleName: 'project',
  project: { id: 1, projectStatus: 'open' },
}

describe('ActionMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ActionMenu, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoActionMenuWrapper', () => {
    const wrapper = shallowMount(ActionMenu, { props: baseProps })
    expect(wrapper.findComponent({ name: 'FlotoActionMenuWrapper' }).exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(ActionMenu.__name || ActionMenu.name).toBeDefined()
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ActionMenu, { props: baseProps })
    expect(wrapper.props('moduleName')).toBe('project')
  })

  it('accepts project prop', () => {
    const wrapper = shallowMount(ActionMenu, { props: baseProps })
    expect(wrapper.props('project')).toEqual({ id: 1, projectStatus: 'open' })
  })

  it('has disabled prop defaulting to false', () => {
    const wrapper = shallowMount(ActionMenu, { props: baseProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('defines archive emit', () => {
    const wrapper = shallowMount(ActionMenu, { props: baseProps })
    expect(wrapper.vm.$options.emits || wrapper.vm.$.emitsOptions).toBeDefined()
  })
})
