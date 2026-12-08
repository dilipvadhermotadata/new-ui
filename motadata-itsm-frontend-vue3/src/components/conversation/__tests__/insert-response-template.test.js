import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/item-selection-list/response-template-list.vue', () => ({
  default: {
    name: 'ResponseTeplateList',
    template: '<div class="response-template-list-stub" />',
  },
}))

vi.mock('../suggested-response-template.vue', () => ({
  default: {
    name: 'SuggestedResponseTeplate',
    template: '<div class="suggested-rt-stub" />',
    props: ['resource'],
  },
}))

import InsertResponseTemplate from '../insert-response-template.vue'

const mountComp = (props = {}) =>
  mount(InsertResponseTemplate, {
    props: {
      resource: { id: 1, subject: 'Test' },
      ...props,
    },
  })

describe('InsertResponseTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hideSuggestedResponseTemplate')).toBe(false)
  })

  it('initializes state correctly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
    expect(state.showDrawer).toBe(false)
    expect(state.selectedItems).toEqual([])
  })

  it('handleAddTemplate emits selected and hides drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 1, content: 'Template content' }]
    state.showDrawer = true
    state.handleAddTemplate()
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('selected')[0][0]).toEqual({ id: 1, content: 'Template content' })
    expect(state.showDrawer).toBe(false)
  })

  it('hideDrawer sets showDrawer to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
  })

  it('setSelectedItems updates selectedItems', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const items = [{ id: 5, name: 'Tmpl' }]
    state.setSelectedItems(items)
    expect(state.selectedItems).toEqual(items)
  })

  it('handleInsertTemplate emits selected and hides drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    const template = { id: 10, content: 'Hello' }
    state.handleInsertTemplate(template)
    expect(wrapper.emitted('selected')[0][0]).toEqual(template)
    expect(state.showDrawer).toBe(false)
  })
})
