import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, query) =>
    list.filter((item) => (item.name || '').toLowerCase().includes(query.toLowerCase()))
  ),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ', BACKSPACE: 'Backspace', ENTER: 'Enter' },
}))

import ParamSelector from '../param-selector.vue'

const sources = [
  { key: 'status', name: 'Status' },
  { key: 'priority', name: 'Priority' },
  { key: 'assignee', name: 'Assignee', advancedSearchParam: true },
  { key: 'hidden_field', name: 'Hidden', hidden: true },
]

const mountComp = (props = {}) =>
  mount(ParamSelector, {
    props: { sources, searchBarPlaceholder: 'Search...', ...props },
  })

describe('ParamSelector', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('availableFilteredSources excludes hidden sources', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.availableFilteredSources.map((s) => s.key)
    expect(keys).not.toContain('hidden_field')
    expect(keys).toContain('status')
  })

  it('filteredSources initializes from sources prop', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.filteredSources.length).toBeGreaterThanOrEqual(sources.length - 1)
  })

  it('reset clears searchText', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchText = 'test'
    await wrapper.vm.$nextTick()
    state.reset()
    await wrapper.vm.$nextTick()
    expect(state.searchText).toBe('')
  })

  it('exposes focusOnInput and reset', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.focusOnInput).toBe('function')
    expect(typeof exposed.reset).toBe('function')
  })

  it('handleKeyDown emits remove on Backspace when searchText is empty', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = new KeyboardEvent('keydown', { key: 'Backspace' })
    state.searchText = ''
    state.handleKeyDown(event)
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('handleKeyDown does not emit remove when searchText has content', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchText = 'some text'
    const event = new KeyboardEvent('keydown', { key: 'Backspace' })
    state.handleKeyDown(event)
    expect(wrapper.emitted('remove')).toBeFalsy()
  })

  it('selectItem emits selected with keyword object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectItem({ keyword: 'test keyword' })
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('selected')[0][0].keyword).toBe('test keyword')
  })

  it('selectItem emits advanced-search-param-selected for advancedSearchParam source', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // selectItem receives sourceKey (the key value), not the object
    // but based on the code, it looks up filteredSources by key
    state.filteredSources = sources
    state.selectItem('assignee')
    expect(wrapper.emitted('advanced-search-param-selected')).toBeTruthy()
  })

  it('selectItem emits selected for regular source', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.filteredSources = sources
    state.selectItem('status')
    expect(wrapper.emitted('selected')).toBeTruthy()
  })

  it('enterHandler emits selected with keyword when no filtered sources', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.filteredSources = []
    state.searchText = 'my search'
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    state.enterHandler(event)
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('selected')[0][0].keyword).toBe('my search')
  })

  it('enterHandler does nothing when allowKeywords is false', () => {
    const wrapper = mountComp({ allowKeywords: false })
    const state = wrapper.vm.$.setupState
    state.searchText = 'something'
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    state.enterHandler(event)
    expect(wrapper.emitted('selected')).toBeFalsy()
  })

  it('updateFilteredSources filters by searchText using searchList', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchText = 'status'
    await wrapper.vm.$nextTick()
    const keys = state.filteredSources.map((s) => s.key)
    expect(keys).toContain('status')
    expect(keys).not.toContain('priority')
  })
})
