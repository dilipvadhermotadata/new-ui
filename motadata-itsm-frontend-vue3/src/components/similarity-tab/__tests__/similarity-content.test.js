import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetSimilaritiesApi = vi.fn()

vi.mock('../similarity-api', () => ({
  getSimilaritiesApi: (...args) => mockGetSimilaritiesApi(...args),
}))

vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: { name: 'TicketSelectionList', template: '<div class="ticket-list" />' },
}))

vi.mock('@/components/item-selection-list/knowledge-list.vue', () => ({
  default: { name: 'KnowledgeSelectionList', template: '<div class="knowledge-list" />' },
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((item) => ({ ...item, transformed: 'ticket' })),
}))

vi.mock('@/data/knowledge', () => ({
  transformKnowledge: vi.fn((item) => ({ ...item, transformed: 'knowledge' })),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    KNOWLEDGE: 'knowledge',
  },
}))

import SimilarityContent from '../similarity-content.vue'

const baseProps = {
  sourceModuleName: 'request',
  destinationModuleName: 'request',
  sourceId: 1,
  source: { id: 1, name: 'Ticket #1' },
  title: 'Similar Tickets',
}

describe('SimilarityContent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSimilaritiesApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('renders without errors', () => {
    const wrapper = mount(SimilarityContent, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('listComponent is TicketSelectionList for request module', () => {
    const wrapper = mount(SimilarityContent, { props: baseProps })
    expect(wrapper.findComponent({ name: 'TicketSelectionList' }).exists()).toBe(true)
  })

  it('listComponent is TicketSelectionList for problem module', () => {
    const wrapper = mount(SimilarityContent, {
      props: { ...baseProps, destinationModuleName: 'problem' },
    })
    expect(wrapper.findComponent({ name: 'TicketSelectionList' }).exists()).toBe(true)
  })

  it('listComponent is KnowledgeSelectionList for knowledge module', () => {
    const wrapper = mount(SimilarityContent, {
      props: { ...baseProps, destinationModuleName: 'knowledge' },
    })
    expect(wrapper.findComponent({ name: 'KnowledgeSelectionList' }).exists()).toBe(true)
  })

  it('listComponent is null for unknown module', () => {
    const wrapper = mount(SimilarityContent, {
      props: { ...baseProps, destinationModuleName: 'unknown' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.listComponent).toBeNull()
  })

  it('hiddenColumns includes due_by for request module', () => {
    const wrapper = mount(SimilarityContent, { props: baseProps })
    const state = wrapper.vm.$.setupState
    expect(state.hiddenColumns).toContain('due_by')
  })

  it('hiddenColumns is empty for change module', () => {
    const wrapper = mount(SimilarityContent, {
      props: { ...baseProps, destinationModuleName: 'change' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hiddenColumns).toEqual([])
  })

  it('similaritiesFetcher calls getSimilaritiesApi and transforms items', async () => {
    mockGetSimilaritiesApi.mockResolvedValue({
      items: [{ id: 10 }],
      total: 1,
    })
    const wrapper = mount(SimilarityContent, { props: baseProps })
    const state = wrapper.vm.$.setupState
    const result = await state.similaritiesFetcher('request', {}, 10, 0)
    expect(mockGetSimilaritiesApi).toHaveBeenCalledWith(
      'request', 1, 'request', {}, 10, 0, {}
    )
    expect(result.items[0].transformed).toBe('ticket')
  })

  it('similaritiesFetcher passes isApproval option when isApproval prop is true', async () => {
    mockGetSimilaritiesApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mount(SimilarityContent, {
      props: { ...baseProps, isApproval: true },
    })
    const state = wrapper.vm.$.setupState
    await state.similaritiesFetcher('request', {}, 10, 0)
    expect(mockGetSimilaritiesApi).toHaveBeenCalledWith(
      'request', 1, 'request', {}, 10, 0, { isApproval: true }
    )
  })
})
