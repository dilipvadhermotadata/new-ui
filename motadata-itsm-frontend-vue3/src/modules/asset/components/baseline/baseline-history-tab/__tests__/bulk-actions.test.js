import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template: '<div class="stub-BulkActionMenu"><slot name="compare" :hide="() => {}" /></div>',
    props: ['actions', 'disabled'],
  },
}))

vi.mock('../action-menu-items/compare.vue', () => ({
  default: {
    name: 'Compare',
    template: '<div class="stub-Compare" />',
    props: ['selectedItems'],
    expose: ['open'],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import BulkActions from '../bulk-actions.vue'

const defaultProps = {
  items: [
    { id: 1, name: 'Baseline A' },
    { id: 2, name: 'Baseline B' },
    { id: 3, name: 'Baseline C' },
  ],
  selectedItemIds: [1, 2],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
}

describe('baseline-history-tab/bulk-actions.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes compare action to BulkActionMenu', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: defaultProps })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).toContain('compare')
  })

  it('is not disabled when exactly 2 items are selected', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: defaultProps })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('disabled')).toBe(false)
  })

  it('is disabled when less than 2 items are selected', () => {
    const wrapper = mountWithPlugins(BulkActions, {
      props: { ...defaultProps, selectedItemIds: [1] },
    })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('disabled')).toBe(true)
  })

  it('is disabled when more than 2 items are selected', () => {
    const wrapper = mountWithPlugins(BulkActions, {
      props: { ...defaultProps, selectedItemIds: [1, 2, 3] },
    })
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('disabled')).toBe(true)
  })

  it('computes selectedItems from selectedItemIds and items', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: defaultProps })
    const setup = wrapper.vm.$.setupState
    expect(setup.selectedItems).toHaveLength(2)
    expect(setup.selectedItems[0].id).toBe(1)
    expect(setup.selectedItems[1].id).toBe(2)
  })

  it('passes selectedItems to Compare component', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: defaultProps })
    const compare = wrapper.findComponent({ name: 'Compare' })
    expect(compare.props('selectedItems')).toHaveLength(2)
  })

  it('renders compare anchor link in compare slot', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: defaultProps })
    expect(wrapper.html()).toContain('compare')
  })
})
