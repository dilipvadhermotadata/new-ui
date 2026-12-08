import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../components/property/property-container.vue', () => ({
  default: {
    name: 'PropertyContainer',
    props: ['resourceId', 'resource', 'assetConfigInfo', 'moduleName', 'disabled'],
    emits: ['refresh', 'property-group-loaded'],
    template: '<div />',
  },
}))

import NonItOverview from '../../components/overview/non-it-overview.vue'

const mountOverview = (props = {}) =>
  shallowMount(NonItOverview, {
    props: {
      resourceId: 1,
      moduleName: 'asset_non_it',
      resource: { id: 1 },
      visibleTabIds: [],
      ...props,
    },
  })

describe('AssetNonItOverview', () => {
  it('hosts the editable property group instead of a read-only preview', () => {
    const assetConfigInfo = { property: ['non_it_property_group'] }
    const wrapper = mountOverview({ assetConfigInfo })
    const container = wrapper.findComponent({ name: 'PropertyContainer' })
    expect(container.exists()).toBe(true)
    expect(container.props()).toMatchObject({
      resourceId: 1,
      moduleName: 'asset_non_it',
      resource: { id: 1 },
      assetConfigInfo,
      disabled: false,
    })
  })

  it('passes the disabled state down so an archived asset cannot be edited', () => {
    const container = mountOverview({ disabled: true }).findComponent({ name: 'PropertyContainer' })
    expect(container.props('disabled')).toBe(true)
  })

  it('forwards refresh and property-group-loaded to the detail page', () => {
    const wrapper = mountOverview()
    const container = wrapper.findComponent({ name: 'PropertyContainer' })
    container.vm.$emit('refresh', undefined)
    container.vm.$emit('property-group-loaded', [])
    expect(wrapper.emitted('refresh')).toEqual([[undefined]])
    expect(wrapper.emitted('property-group-loaded')).toEqual([[[]]])
  })

  it('has no View More link to a Properties tab', () => {
    const wrapper = mountOverview({ visibleTabIds: ['property'] })
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
    expect(wrapper.emitted('navigate-tab')).toBeUndefined()
  })
})
