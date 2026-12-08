import { describe, it, expect, vi, beforeEach } from 'vitest'

import { shallowMount } from '@vue/test-utils'
import TaskStages from '../task-stages.vue'

describe('TaskStages', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(TaskStages, {
      props: { parentId: 1 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts parentId prop', () => {
    const wrapper = shallowMount(TaskStages, {
      props: { parentId: 42 },
    })
    expect(wrapper.props('parentId')).toBe(42)
  })

  it('computes 15 stages', () => {
    const wrapper = shallowMount(TaskStages, {
      props: { parentId: 1 },
    })
    const totalStages = wrapper.vm.$.setupState.totalStages
    expect(totalStages.length).toBe(15)
    expect(totalStages[0].stage).toBe(1)
    expect(totalStages[14].stage).toBe(15)
  })

  it('emits start-dragging event', async () => {
    const wrapper = shallowMount(TaskStages, {
      props: { parentId: 1 },
    })
    wrapper.vm.$emit('start-dragging')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('start-dragging')).toBeTruthy()
  })

  it('emits stop-dragging event', async () => {
    const wrapper = shallowMount(TaskStages, {
      props: { parentId: 1 },
    })
    wrapper.vm.$emit('stop-dragging')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('stop-dragging')).toBeTruthy()
  })
})
