import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../../../../ai-management-api', () => ({
  searchAiKnowledgeSetApi: vi.fn(() => Promise.resolve([])),
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import { searchAiKnowledgeSetApi } from '../../../../ai-management-api'
import TestCollectionsPanel from '../test-collections-panel.vue'

const slotStub = (name) => ({
  name,
  props: ['vid', 'modelValue', 'loading'],
  emits: ['click', 'update:modelValue'],
  template: '<div><slot name="label" /><slot name="header" /><slot name="trigger" /><slot /></div>',
})

const global = {
  stubs: {
    FlotoFormItem: slotStub('FlotoFormItem'),
    MTooltip: slotStub('MTooltip'),
    MCollapsePanel: slotStub('MCollapsePanel'),
    MButton: slotStub('MButton'),
    AiThresholdSlider: slotStub('AiThresholdSlider'),
  },
}

const results = [
  {
    isKnowledge: true,
    label: 'KB-1',
    subject: 'Subject One',
    maxScore: 0.91234,
    items: [{ content: 'chunk body', charCount: 42 }, { content: 'abc' }],
  },
  {
    isKnowledge: true,
    label: 'KB-2',
    maxScore: 0.5,
    items: [],
  },
  {
    label: 'knowledge_base',
    sourceType: 'website',
    maxScore: 0.3,
    items: [{ content: 'w' }],
  },
  { label: 'My doc', sourceType: 'file', maxScore: 0.2, items: [{}] },
]

describe('test-collections-panel.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required datasetId', () => {
    const w = shallowMountWithPlugins(TestCollectionsPanel, { props: { datasetId: 1 } })
    expect(w.exists()).toBe(true)
  })

  describe('behaviour', () => {
    const mountIt = (props = {}) =>
      mountWithPlugins(TestCollectionsPanel, { props: { datasetId: '7', ...props }, global })
    const item = (w, vid) =>
      w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('vid') === vid)
    const buttons = (w) => w.findAllComponents({ name: 'MButton' })

    it('shows the empty hint and does not search for a blank query', async () => {
      const w = mountIt()
      expect(w.text()).toContain('enter_query_to_test')
      await buttons(w)[1].vm.$emit('click')
      item(w, 'test-collections-query').vm.$emit('update:modelValue', '   ')
      await buttons(w)[1].vm.$emit('click')
      expect(searchAiKnowledgeSetApi).not.toHaveBeenCalled()
    })

    it('retrieves with query, topK and threshold and renders grouped results', async () => {
      searchAiKnowledgeSetApi.mockResolvedValueOnce(results)
      const w = mountIt()
      item(w, 'test-collections-query').vm.$emit('update:modelValue', 'how to')
      item(w, 'test-collections-topk').vm.$emit('update:modelValue', 3)
      w.findComponent({ name: 'AiThresholdSlider' }).vm.$emit('update:modelValue', 0.8)
      await w.vm.$nextTick()
      buttons(w)[1].vm.$emit('click')
      await flushPromises()
      expect(searchAiKnowledgeSetApi).toHaveBeenCalledWith('7', {
        query: 'how to',
        datasetId: 7,
        topK: 3,
        vectorScore: 0.8,
      })
      expect(w.text()).not.toContain('enter_query_to_test')
      expect(w.text()).toContain('Subject One')
      expect(w.text()).toContain('KB-2')
      expect(w.text()).toContain('0.9123')
      expect(w.text()).toContain('knowledge_base')
      expect(w.text()).toContain('My doc')
      expect(w.text()).toContain('chunk #1')
      expect(w.text()).toContain('chunk body')
      expect(w.text()).toContain('website')
    })

    it('Enter key in the query box triggers retrieve', async () => {
      searchAiKnowledgeSetApi.mockResolvedValueOnce(results)
      const w = mountIt()
      item(w, 'test-collections-query').vm.$emit('update:modelValue', 'q')
      await w.vm.$nextTick()
      item(w, 'test-collections-query').element.parentElement.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      )
      await flushPromises()
      expect(searchAiKnowledgeSetApi).toHaveBeenCalledTimes(1)
    })

    it('reset clears query, results and restores defaults', async () => {
      searchAiKnowledgeSetApi.mockResolvedValueOnce(results)
      const w = mountIt()
      item(w, 'test-collections-query').vm.$emit('update:modelValue', 'q')
      item(w, 'test-collections-topk').vm.$emit('update:modelValue', 9)
      await w.vm.$nextTick()
      buttons(w)[1].vm.$emit('click')
      await flushPromises()
      buttons(w)[0].vm.$emit('click')
      await w.vm.$nextTick()
      const s = w.vm.$.setupState
      expect([s.query, s.topK, s.scopeThreshold, s.searchResults]).toEqual(['', 5, 0.6, []])
      expect(w.text()).toContain('enter_query_to_test')
    })

    it('keeps results empty and stops loading when the API fails', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      searchAiKnowledgeSetApi.mockRejectedValueOnce(new Error('bad'))
      const w = mountIt()
      item(w, 'test-collections-query').vm.$emit('update:modelValue', 'q')
      await w.vm.$nextTick()
      buttons(w)[1].vm.$emit('click')
      await flushPromises()
      expect(w.vm.$.setupState.loading).toBe(false)
      expect(w.vm.$.setupState.searchResults).toEqual([])
      spy.mockRestore()
    })

    it('treats a null response as no results', async () => {
      searchAiKnowledgeSetApi.mockResolvedValueOnce(null)
      const w = mountIt()
      item(w, 'test-collections-query').vm.$emit('update:modelValue', 'q')
      await w.vm.$nextTick()
      buttons(w)[1].vm.$emit('click')
      await flushPromises()
      expect(w.vm.$.setupState.searchResults).toEqual([])
    })
  })
})
