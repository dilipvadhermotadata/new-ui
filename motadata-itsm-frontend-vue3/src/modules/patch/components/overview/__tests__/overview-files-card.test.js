import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.count}` : k) }),
}))

import OverviewFilesCard from '../overview-files-card.vue'

describe('OverviewFilesCard', () => {
  const defaultProps = {
    resource: { downloadFileDetails: [], source: 'patch_scanning' },
    resourceId: 42,
    updateApi: vi.fn(),
  }

  const mountComponent = (props = {}, extraCount = 0) =>
    shallowMount(OverviewFilesCard, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          MCard: {
            name: 'MCard',
            template: '<div><slot name="header" /><slot name="extra" /><slot /></div>',
          },
          PatchPanelFileDetails: {
            name: 'PatchPanelFileDetails',
            props: ['resource', 'resourceId', 'updateApi', 'limit'],
            template: '<div class="stub-panel" />',
            expose: ['extraCount'],
            setup() {
              return { extraCount }
            },
          },
        },
      },
    })

  it('passes the resource, resourceId, updateApi and preview limit through to the panel', () => {
    const wrapper = mountComponent()
    const panel = wrapper.findComponent({ name: 'PatchPanelFileDetails' })
    expect(panel.props('resource')).toEqual(defaultProps.resource)
    expect(panel.props('resourceId')).toBe(42)
    expect(panel.props('updateApi')).toBe(defaultProps.updateApi)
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

  it('emits navigate to the fileDetails panel', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.emit('navigate', 'panel:fileDetails')
    expect(wrapper.emitted('navigate')[0]).toEqual(['panel:fileDetails'])
  })

  it('relays the panel refresh event', () => {
    const wrapper = mountComponent()
    const panel = wrapper.findComponent({ name: 'PatchPanelFileDetails' })
    panel.vm.$emit('refresh', ['download_url'])
    expect(wrapper.emitted('refresh')[0]).toEqual([['download_url']])
  })
})
