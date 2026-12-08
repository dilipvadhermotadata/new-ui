import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import TaskSearchBox from '../task-search-box.vue'

const mountComp = (props = {}) =>
  mount(TaskSearchBox, {
    props: {
      modelValue: { sortBy: 'createdTime' },
      ...props,
    },
  })

describe('TaskSearchBox', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('handleChange merges change with current modelValue', () => {
    const wrapper = mountComp({ modelValue: { sortBy: 'createdTime', keyword: 'old' } })
    const state = wrapper.vm.$.setupState
    state.handleChange({ keyword: 'new' })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ sortBy: 'createdTime', keyword: 'new' })
  })

  it('handleChange with sortBy toggles sort direction', () => {
    const wrapper = mountComp({ modelValue: { sortBy: 'createdTime' } })
    const state = wrapper.vm.$.setupState
    state.handleChange({ sortBy: '-createdTime' })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].sortBy).toBe('-createdTime')
  })

  it('handleChange preserves all existing modelValue fields', () => {
    const wrapper = mountComp({
      modelValue: { sortBy: 'createdTime', extra: 'preserve' },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange({ keyword: 'test' })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].extra).toBe('preserve')
    expect(emitted[0][0].keyword).toBe('test')
  })

  it('initializes searchTerm as empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchTerm).toBe('')
  })

  it('starts from the restored keyword, so the box matches the list after Edit -> back', () => {
    const wrapper = mountComp({ modelValue: { sortBy: 'createdTime', keyword: 'vpn' } })
    expect(wrapper.vm.$.setupState.searchTerm).toBe('vpn')
  })

  it('handleChange emits update:modelValue event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleChange({ keyword: 'test' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleChange with empty keyword emits empty keyword', () => {
    const wrapper = mountComp({ modelValue: { sortBy: 'createdTime', keyword: 'old' } })
    const state = wrapper.vm.$.setupState
    state.handleChange({ keyword: '' })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].keyword).toBe('')
  })

  it('handleChange overrides existing key with new value', () => {
    const wrapper = mountComp({ modelValue: { sortBy: 'createdTime', page: 1 } })
    const state = wrapper.vm.$.setupState
    state.handleChange({ page: 2 })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].page).toBe(2)
  })

  it('handleChange with ascending sortBy emits ascending sortBy', () => {
    const wrapper = mountComp({ modelValue: { sortBy: '-createdTime' } })
    const state = wrapper.vm.$.setupState
    state.handleChange({ sortBy: 'createdTime' })
    expect(wrapper.emitted('update:modelValue')[0][0].sortBy).toBe('createdTime')
  })

  it('renders without errors with empty modelValue object', () => {
    const wrapper = mountComp({ modelValue: {} })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm can be updated', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'hello'
    expect(state.searchTerm).toBe('hello')
  })

  it('emits the chosen status filter key from the shared dropdown', async () => {
    const wrapper = mountComp()
    const dropdown = wrapper.findComponent({ name: 'FieldFilterDropdown' })
    expect(dropdown.exists()).toBe(true)
    expect(dropdown.props('modelValue')).toBe('all')
    await dropdown.vm.$emit('change', { key: 'unresolved' })
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      sortBy: 'createdTime',
      statusFilter: 'unresolved',
    })
  })

  it('offers all, unresolved and closed task choices', () => {
    const wrapper = mountComp()
    const keys = wrapper
      .findComponent({ name: 'FieldFilterDropdown' })
      .props('options')
      .map((o) => o.key)
    expect(keys).toEqual(['all', 'unresolved', 'closed'])
  })
})
