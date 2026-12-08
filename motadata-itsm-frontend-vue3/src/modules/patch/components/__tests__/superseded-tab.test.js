import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../superseded/superseded-graph.vue', () => ({
  default: { name: 'SupersededGraph', props: ['resource'], template: '<div />' },
}))

import SupersededTab from '../superseded-tab.vue'

describe('SupersededTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) =>
    shallowMount(SupersededTab, { props: { resource: { uuid: 'abc' }, ...props } })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('renders the superseded graph', () => {
    expect(mountComponent().findComponent({ name: 'SupersededGraph' }).exists()).toBe(true)
  })

  it('passes the resource through to the graph', () => {
    const resource = { uuid: 'patch-1', name: 'PCH-1', title: 'Cumulative Update' }
    const graph = mountComponent({ resource }).findComponent({ name: 'SupersededGraph' })
    expect(graph.props('resource')).toEqual(resource)
  })
})
