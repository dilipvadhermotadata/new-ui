import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import DownloadsFilter from '../downloads-filter.vue'

const defaultValue = { fromDate: 1000000, toDate: 2000000, createdById: 0 }

const mountComp = (props = {}) =>
  mount(DownloadsFilter, {
    props: { value: defaultValue, ...props },
  })

describe('DownloadsFilter', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes fromDate from value prop', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.fromDate).toBe(1000000)
  })

  it('initializes toDate from value prop', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.toDate).toBe(2000000)
  })

  it('initializes createdById from value prop', () => {
    const wrapper = mountComp({ value: { ...defaultValue, createdById: 5 } })
    const state = wrapper.vm.$.setupState
    expect(state.createdById).toBe(5)
  })

  it('handleApply emits change with current state', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.fromDate = 111
    state.toDate = 222
    state.createdById = 3
    state.handleApply()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    const emitted = wrapper.emitted('change')[0][0]
    expect(emitted.fromDate).toBe(111)
    expect(emitted.toDate).toBe(222)
    expect(emitted.createdById).toBe(3)
  })

  it('syncs state when value prop changes', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await wrapper.setProps({ value: { fromDate: 500, toDate: 600, createdById: 7 } })
    expect(state.fromDate).toBe(500)
    expect(state.toDate).toBe(600)
    expect(state.createdById).toBe(7)
  })
})
