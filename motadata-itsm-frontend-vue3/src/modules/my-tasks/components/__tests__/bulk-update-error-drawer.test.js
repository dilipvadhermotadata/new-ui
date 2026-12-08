import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k), tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, action, opts) => ({ name: `${module}.${action}`, ...opts })),
  }),
}))

vi.mock('@/components/table/resizable-table.vue', () => ({
  default: { name: 'ResizableTable', template: '<div><slot /></div>' },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span />' },
}))

import BulkUpdateErrorDrawer from '../bulk-update-error-drawer.vue'

const mountComp = (props = {}) =>
  shallowMount(BulkUpdateErrorDrawer, {
    props: {
      errors: [],
      moduleName: 'task',
      ...props,
    },
  })

describe('BulkUpdateErrorDrawer', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('accepts errors prop', () => {
    const errors = [{ id: 1, name: 'TASK-1', subject: 'Fix bug', message: 'Access denied' }]
    const wrapper = mountComp({ errors })
    expect(wrapper.props('errors')).toHaveLength(1)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'task' })
    expect(wrapper.props('moduleName')).toBe('task')
  })

  it('accepts empty errors array', () => {
    const wrapper = mountComp({ errors: [] })
    expect(wrapper.props('errors')).toEqual([])
  })

  it('isOpen can be set to true', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.isOpen = true
    expect(wrapper.vm.$.setupState.isOpen).toBe(true)
  })

  it('modulesStore is initialized', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.modulesStore).toBeDefined()
  })
})
