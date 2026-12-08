import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/modules/knowledge/knowledge-api', () => ({
  relatedKnowledgeForCreateTicketApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', props: ['name', 'subject', 'link'], template: '<div class="resource-title-stub" />' },
}))
vi.mock('@/modules', () => ({
  default: { getModuleRoute: vi.fn(() => '/dummy') },
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', KNOWLEDGE: 'knowledge' },
}))

import RelatedKnowledge from '../related-knowledge.vue'
import { relatedKnowledgeForCreateTicketApi } from '@/modules/knowledge/knowledge-api'

beforeEach(() => {
  vi.clearAllMocks()
  relatedKnowledgeForCreateTicketApi.mockResolvedValue({ items: [], total: 0 })
})

describe('RelatedKnowledge', () => {
  it('renders without errors', () => {
    const wrapper = mount(RelatedKnowledge)
    expect(wrapper.exists()).toBe(true)
  })

  it('fetchRelatedKb returns empty result when search text is empty', async () => {
    const wrapper = mount(RelatedKnowledge)
    const result = await wrapper.vm.fetchRelatedKb(10, 0)
    expect(result).toEqual({ items: [], total: 0 })
    expect(relatedKnowledgeForCreateTicketApi).not.toHaveBeenCalled()
  })

  it('fetchRelatedKb calls the API when search text is non-empty', async () => {
    relatedKnowledgeForCreateTicketApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount(RelatedKnowledge, {
      props: { relatedKnowledgeSearchText: { subjectText: 's', descriptionText: 'd' } },
    })
    const result = await wrapper.vm.fetchRelatedKb(10, 0)
    expect(relatedKnowledgeForCreateTicketApi).toHaveBeenCalledWith(
      false,
      'request',
      { subjectText: 's', descriptionText: 'd' },
      0,
      10
    )
    expect(result.items).toHaveLength(1)
  })

  it('refresh calls the crud container ref when present', () => {
    const wrapper = mount(RelatedKnowledge)
    const refresh = vi.fn()
    wrapper.vm.realtedKbRef = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('refresh is a no-op when ref is null', () => {
    const wrapper = mount(RelatedKnowledge)
    wrapper.vm.realtedKbRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  it('exposes one column with key "name"', () => {
    const wrapper = mount(RelatedKnowledge)
    expect(wrapper.vm.columns).toHaveLength(1)
    expect(wrapper.vm.columns[0].key).toBe('name')
  })
})
