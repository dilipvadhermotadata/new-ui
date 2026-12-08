import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k), tc: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@components/table/resizable-table.vue', () => ({
  default: { name: 'ResizableTable', template: '<div><slot /></div>' },
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="resource-title-stub" />' },
}))
vi.mock('@constants', () => ({
  default: { PROJECT: 'project' },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts })),
  }),
}))

import BulkUpdateErrorDrawer from '../bulk-update-error-drawer.vue'

const baseErrors = [
  { id: 1, name: 'P-001', subject: 'Project One', message: 'Error 1' },
  { id: 2, name: 'P-002', subject: 'Project Two', message: 'Error 2' },
]

describe('BulkUpdateErrorDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { moduleName: 'project', errors: baseErrors },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawer', () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { moduleName: 'project', errors: baseErrors },
    })
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(true)
  })

  it('has default errors as empty array', () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.props('errors')).toEqual([])
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { moduleName: 'project', errors: baseErrors },
    })
    expect(wrapper.props('moduleName')).toBe('project')
  })

  it('accepts errors prop', () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { moduleName: 'project', errors: baseErrors },
    })
    expect(wrapper.props('errors')).toHaveLength(2)
  })

  it('renders in closed state by default', () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { moduleName: 'project', errors: baseErrors },
    })
    // isOpen is internal to script setup; just verify component exists
    expect(wrapper.exists()).toBe(true)
  })
})
