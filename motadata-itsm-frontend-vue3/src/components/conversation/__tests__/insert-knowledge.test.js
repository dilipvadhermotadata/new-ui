import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/knowledge/knowledge-api', () => ({
  relatedKnowledgeApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/components/item-selection-list/knowledge-list.vue', () => ({
  default: {
    name: 'KBSelectionList',
    template: '<div class="kb-list-stub"><slot /><slot name="after-title" /></div>',
    props: ['selectable', 'searchable', 'maxAllowedSelection', 'fetchFn', 'allowKeywords'],
    methods: { refresh: vi.fn() },
  },
}))

vi.mock('../suggested-knowledge.vue', () => ({
  default: {
    name: 'SuggestedKnowledge',
    template: '<div class="suggested-kb-stub" />',
    props: ['resource'],
  },
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

import InsertKnowledge from '../insert-knowledge.vue'

const mountComp = (props = {}) =>
  mount(InsertKnowledge, {
    props: {
      resource: { id: 1, subject: 'Test subject' },
      ...props,
    },
  })

describe('InsertKnowledge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('size')).toBe('md')
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('title')).toBe('')
    expect(wrapper.props('hideSuggestedKnowledge')).toBe(false)
  })

  it('initializes state correctly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
    expect(state.showDrawer).toBe(false)
    expect(state.selectedItems).toEqual([])
  })

  it('knowledgeType defaults to suggestedKb when hideSuggestedKnowledge is false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.knowledgeType).toBe('suggestedKb')
  })

  it('knowledgeType defaults to allKb when hideSuggestedKnowledge is true', () => {
    const wrapper = mountComp({ hideSuggestedKnowledge: true })
    const state = wrapper.vm.$.setupState
    expect(state.knowledgeType).toBe('allKb')
  })

  it('computedTitle returns prop title when provided', () => {
    const wrapper = mountComp({ title: 'Custom Title' })
    const state = wrapper.vm.$.setupState
    expect(state.computedTitle).toBe('Custom Title')
  })

  it('computedTitle falls back to insert_knowledge when title is empty', () => {
    const wrapper = mountComp({ title: '' })
    const state = wrapper.vm.$.setupState
    expect(state.computedTitle).toBe('insert_knowledge')
  })

  it('openDrawer sets showDrawer to true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.openDrawer()
    expect(state.showDrawer).toBe(true)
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
    const items = [{ id: 1, name: 'KB Article' }]
    state.setSelectedItems(items)
    expect(state.selectedItems).toEqual(items)
  })

  it('handleAddKb emits selected and hides drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 1, name: 'Article' }]
    state.showDrawer = true
    state.handleAddKb()
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('selected')[0][0]).toEqual({ id: 1, name: 'Article' })
    expect(state.showDrawer).toBe(false)
    expect(state.selectedItems).toEqual([])
  })

  it('handleAddLink emits selected with true flag', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 2 }]
    state.handleAddLink()
    expect(wrapper.emitted('selected')[0][0]).toEqual({ id: 2 })
    expect(wrapper.emitted('selected')[0][1]).toBe(true)
    expect(state.showDrawer).toBe(false)
  })

  it('handleInsertKnowledge emits selected and hides drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.handleInsertKnowledge({ id: 3, name: 'KB' })
    expect(wrapper.emitted('selected')[0][0]).toEqual({ id: 3, name: 'KB' })
    expect(state.showDrawer).toBe(false)
  })

  it('handleKeyDown prevents default on space key', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = new KeyboardEvent('keydown', { key: ' ' })
    const preventSpy = vi.spyOn(event, 'preventDefault')
    state.handleKeyDown(event)
    expect(preventSpy).toHaveBeenCalled()
  })
})
