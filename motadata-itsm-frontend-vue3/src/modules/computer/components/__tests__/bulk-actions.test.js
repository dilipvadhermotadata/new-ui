/**
 * Test type: Component
 * Covers: components/bulk-actions.vue — multi-select actions, emitted events
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template:
      '<div class="stub-BulkActionMenu"><slot name="installPatch" :hide="() => {}" /><slot name="uninstallPatch" :hide="() => {}" /><slot name="manualPatch" :hide="() => {}" /></div>',
    props: ['actions'],
  },
}))

vi.mock('@modules/patch/components/action-menu-items/deploy-action.vue', () => ({
  default: {
    name: 'DeployAction',
    template: '<div class="stub-DeployAction"></div>',
    props: ['agentIds', 'title', 'action'],
  },
}))

vi.mock('@modules/patch/components/action-menu-items/archive.vue', () => ({
  default: {
    name: 'Archive',
    template: '<div class="stub-Archive"></div>',
    props: ['title', 'action', 'agentIds', 'moduleName'],
  },
}))

import BulkActions from '../bulk-actions.vue'

describe('BulkActions', () => {
  const defaultProps = {
    selectedItemIds: [1, 2, 3],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
    moduleName: 'computer',
  }

  function createWrapper(props = {}) {
    return shallowMount(BulkActions, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows installPatch action when mode is missing', () => {
    const wrapper = createWrapper({ mode: 'missing' })
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(bulkMenu.props('actions')).toContain('installPatch')
  })

  it('shows uninstallPatch action when mode is installed', () => {
    const wrapper = createWrapper({ mode: 'installed' })
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(bulkMenu.props('actions')).toContain('uninstallPatch')
  })

  it('includes manualPatch when allowManualPatchAction is true', () => {
    const wrapper = createWrapper({
      mode: 'missing',
      allowManualPatchAction: true,
    })
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(bulkMenu.props('actions')).toContain('manualPatch')
  })

  it('returns empty actions when mode is undefined', () => {
    const wrapper = createWrapper({ mode: undefined })
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(bulkMenu.props('actions')).toEqual([])
  })

  it('emits delete with selectedItemIds on handleBulkDelete', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleBulkDelete()
    expect(wrapper.emitted('delete')).toBeTruthy()
    expect(wrapper.emitted('delete')[0][0]).toEqual([1, 2, 3])
  })

  it('allowManualPatchAction defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('allowManualPatchAction')).toBe(false)
  })

  it('does not include manualPatch by default', () => {
    const wrapper = createWrapper({ mode: 'missing' })
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(bulkMenu.props('actions')).not.toContain('manualPatch')
  })

  it('combines mode action with manualPatch when both active', () => {
    const wrapper = createWrapper({
      mode: 'installed',
      allowManualPatchAction: true,
    })
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(bulkMenu.props('actions')).toEqual(['uninstallPatch', 'manualPatch'])
  })
})
