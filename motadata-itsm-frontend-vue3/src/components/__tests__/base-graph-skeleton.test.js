import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GraphSkeleton from '../_base-graph-skeleton.vue'

describe('FlotoGraphSkeleton', () => {
  it('draws a centre node flanked by three placeholder nodes a side by default', () => {
    const wrapper = mount(GraphSkeleton)
    expect(wrapper.findAll('.rounded-lg')).toHaveLength(7)
  })

  it('scales the flanking nodes with sideCount', () => {
    const wrapper = mount(GraphSkeleton, { props: { sideCount: 1 } })
    expect(wrapper.findAll('.rounded-lg')).toHaveLength(3)
  })

  it('draws the relationship layout — a toolbar over round satellites on curved edges', () => {
    const wrapper = mount(GraphSkeleton, { props: { variant: 'radial' } })
    expect(wrapper.findAll('.radial-node')).toHaveLength(4)
    expect(wrapper.findAll('path')).toHaveLength(4)
    expect(wrapper.find('.border-b').exists()).toBe(true)
    expect(wrapper.findAll('.rounded-lg')).toHaveLength(0)
  })
})
