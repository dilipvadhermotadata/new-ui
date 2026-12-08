/**
 * Test type: Component
 * Covers: admin/components/admin-module-card.vue
 *   - cardAction routes to the first child's action when the item has children
 *   - cardAction falls back to item.action when there are no children
 *   - recordOpen records module usage on click
 * (Behaviour added on branch improvement/TFS-42750: parent cards open their first child.)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const recordModuleUsageApi = vi.hoisted(() => vi.fn())

vi.mock('@/state/module-usage/api', () => ({ recordModuleUsageApi }))
vi.mock('../marked-content.vue', () => ({
  default: { name: 'MarkedContent', template: '<div><slot /></div>' },
}))

import AdminModuleCard from '../admin-module-card.vue'

const FlotoLink = { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' }

const mountCard = (item) =>
  shallowMount(AdminModuleCard, {
    props: { item },
    global: {
      stubs: {
        FlotoLink,
        MCard: { template: '<div><slot /></div>' },
        MIcon: { template: '<span />' },
        MarkedContent: { template: '<div><slot /></div>' },
      },
    },
  })

const linkTarget = (wrapper) => wrapper.findComponent(FlotoLink).props('to')

describe('admin/components/admin-module-card.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('routes to the first child action when the item has children', () => {
    const wrapper = mountCard({
      key: 'asset-configuration',
      title: 'Asset Configuration',
      action: { name: 'asset-config' },
      children: [
        { key: 'c1', action: { name: 'asset-config', query: { tab: 'general' } } },
        { key: 'c2', action: { name: 'asset-config', query: { tab: 'depreciation' } } },
      ],
    })
    expect(linkTarget(wrapper)).toEqual({ name: 'asset-config', query: { tab: 'general' } })
  })

  it('falls back to item.action when there are no children', () => {
    const wrapper = mountCard({ key: 'users', title: 'Users', action: { name: 'user-list' } })
    expect(linkTarget(wrapper)).toEqual({ name: 'user-list' })
  })

  it('falls back to item.action when children is an empty array', () => {
    const wrapper = mountCard({ key: 'x', action: { name: 'x-list' }, children: [] })
    expect(linkTarget(wrapper)).toEqual({ name: 'x-list' })
  })

  it('records module usage with the item key on click', async () => {
    const wrapper = mountCard({ key: 'users', action: { name: 'user-list' } })
    await wrapper.findComponent(FlotoLink).trigger('click')
    expect(recordModuleUsageApi).toHaveBeenCalledWith('users')
  })
})
