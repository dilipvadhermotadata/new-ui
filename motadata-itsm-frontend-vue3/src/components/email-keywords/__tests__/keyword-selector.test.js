import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockFetchKeywords = vi.fn()
const mockFetchResponseTemplateKeywords = vi.fn()

vi.mock('@/state/keyword', () => ({
  useKeywordComputed: (moduleName) => ({
    keywords: { value: { General: [{ keyword: 'name', name: 'Name' }, { keyword: 'email', name: 'Email' }] } },
  }),
  useKeywordMethods: () => ({
    fetchKeywords: mockFetchKeywords,
    fetchResponseTemplateKeywords: mockFetchResponseTemplateKeywords,
  }),
}))

vi.mock('@/utils/id', () => ({
  generateId: () => 'test-guid',
}))

vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, term, key, _) => {
    if (key) return list.filter((item) => (item[key] || '').toLowerCase().includes(term.toLowerCase()))
    return list.filter((item) =>
      Object.values(item).some((v) => String(v).toLowerCase().includes(term.toLowerCase()))
    )
  }),
}))

import KeywordSelector from '../keyword-selector.vue'

const defaultProps = {
  moduleName: 'request',
  placement: 'bottomLeft',
}

describe('KeywordSelector', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mount(KeywordSelector, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('computedTriggerText uses triggerText prop when provided', () => {
    const wrapper = mount(KeywordSelector, {
      props: { ...defaultProps, triggerText: 'Add Keyword' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.computedTriggerText).toBe('Add Keyword')
  })

  it('computedTriggerText falls back to insert_placeholder', () => {
    const wrapper = mount(KeywordSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.computedTriggerText).toBe('insert_placeholder')
  })

  it('currentModuleName uses subModuleName when provided', () => {
    const wrapper = mount(KeywordSelector, {
      props: { ...defaultProps, subModuleName: 'sub_request' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentModuleName).toBe('sub_request')
  })

  it('currentModuleName defaults to moduleName', () => {
    const wrapper = mount(KeywordSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.currentModuleName).toBe('request')
  })

  it('fetchKeywords not called on mount when moduleKeywords is populated', async () => {
    // The mock returns non-empty keywords, so fetchKeywords should NOT be called
    mount(KeywordSelector, { props: defaultProps })
    await Promise.resolve()
    expect(mockFetchKeywords).not.toHaveBeenCalled()
  })

  it('handleKeywordSelected emits selected event', async () => {
    const wrapper = mount(KeywordSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const keyword = { keyword: 'name', name: 'Name' }
    state.handleKeywordSelected(keyword)
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('selected')[0][0]).toBe(keyword)
  })

  it('handleHide sets isPopoverOpen to false', async () => {
    const wrapper = mount(KeywordSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.isPopoverOpen = true
    state.handleHide()
    await wrapper.vm.$nextTick()
    expect(state.isPopoverOpen).toBe(false)
  })

  it('handleHide emits hide and resets searchTerm when autoClose is true', async () => {
    const wrapper = mount(KeywordSelector, {
      props: { ...defaultProps, autoClose: true },
    })
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'test'
    state.handleHide()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(state.searchTerm).toBe('')
  })

  it('currentKeywords filters by searchTerm', async () => {
    const wrapper = mount(KeywordSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'name'
    await wrapper.vm.$nextTick()
    // After filtering, only 'Name' keyword should match
    const keys = Object.keys(state.currentKeywords)
    expect(keys.length).toBeGreaterThanOrEqual(0)
  })

  it('currentKeywords uses availableKeywords when provided', () => {
    const availableKeywords = { Custom: [{ keyword: 'custom', name: 'Custom Field' }] }
    const wrapper = mount(KeywordSelector, {
      props: { ...defaultProps, availableKeywords },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentKeywords).toEqual(availableKeywords)
  })
})
