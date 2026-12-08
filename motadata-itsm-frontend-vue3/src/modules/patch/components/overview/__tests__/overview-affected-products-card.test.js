import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.count}` : k), tc: (k) => k }),
}))

import OverviewAffectedProductsCard from '../overview-affected-products-card.vue'

describe('OverviewAffectedProductsCard', () => {
  const defaultProps = {
    resource: { affectedProducts: [1, 2, 3], platform: 'windows' },
  }

  const mountComponent = (props = {}, extraCount = 0) =>
    shallowMount(OverviewAffectedProductsCard, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          MCard: {
            name: 'MCard',
            template: '<div><slot name="header" /><slot name="extra" /><slot /></div>',
          },
          PatchPanelAffectedProducts: {
            name: 'PatchPanelAffectedProducts',
            props: ['resource', 'limit'],
            template: '<div class="stub-panel" />',
            // shallowMount resolves template refs to the stub's own exposed API
            expose: ['extraCount'],
            setup() {
              return { extraCount }
            },
          },
        },
      },
    })

  it('passes the resource and preview limit through to the panel', () => {
    const wrapper = mountComponent()
    const panel = wrapper.findComponent({ name: 'PatchPanelAffectedProducts' })
    expect(panel.props('resource')).toEqual(defaultProps.resource)
    expect(panel.props('limit')).toBe(2)
  })

  it('hides the "more" link when the panel reports no extra items', () => {
    const wrapper = mountComponent({}, 0)
    expect(wrapper.text()).not.toContain('more')
  })

  it('shows "+n more" once the panel reports extra items', async () => {
    const wrapper = mountComponent({}, 1)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('plus_n_more:1')
  })

  it('emits navigate to the affectedProducts panel', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.emit('navigate', 'panel:affectedProducts')
    expect(wrapper.emitted('navigate')[0]).toEqual(['panel:affectedProducts'])
  })
})
