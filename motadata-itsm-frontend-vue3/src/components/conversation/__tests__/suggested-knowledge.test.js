import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@modules/knowledge/knowledge-api', () => ({
  getKnowledgeApi: vi.fn(() => Promise.resolve({ id: 42, name: 'KB-001', subject: 'How to fix' })),
}))

import { getKnowledgeApi } from '@modules/knowledge/knowledge-api'
import SuggestedKnowledge from '../suggested-knowledge.vue'

const mountComp = (props = {}, provide = {}) =>
  mount(SuggestedKnowledge, {
    props: {
      resource: { id: 100 },
      ...props,
    },
    global: {
      provide: {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [],
        },
        ...provide,
      },
    },
  })

describe('SuggestedKnowledge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes knowledge as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.knowledge).toEqual({})
  })

  it('suggestedValues returns undefined when no matching field value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toBeUndefined()
  })

  it('suggestedValues returns field value when matching refId and suggestedKbId', () => {
    const wrapper = mountComp(
      { resource: { id: 100 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 100, suggestedKbId: 42 }],
        },
      }
    )
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toEqual({ refId: 100, suggestedKbId: 42 })
  })

  it('suggestedValues returns undefined when field has no suggestedKbId', () => {
    const wrapper = mountComp(
      { resource: { id: 100 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 100 }],
        },
      }
    )
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toBeUndefined()
  })

  it('does not render content when no suggestedKbId', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.suggested-item-container').exists()).toBe(false)
  })

  it('fetches knowledge via getKnowledgeApi when suggestedKbId exists', async () => {
    const wrapper = mountComp(
      { resource: { id: 100 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 100, suggestedKbId: 42 }],
        },
      }
    )
    expect(getKnowledgeApi).toHaveBeenCalledWith(42)
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.knowledge).toEqual({
        id: 42,
        name: 'KB-001',
        subject: 'How to fix',
      })
    })
  })

  it('does not call getKnowledgeApi when no suggestedKbId', () => {
    mountComp()
    expect(getKnowledgeApi).not.toHaveBeenCalled()
  })

  it('renders fetched knowledge name and subject', async () => {
    const wrapper = mountComp(
      { resource: { id: 100 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 100, suggestedKbId: 42 }],
        },
      }
    )
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('KB-001: How to fix')
    })
  })

  it('handleSuggestedItemSelect emits insert with knowledge', () => {
    const wrapper = mountComp(
      { resource: { id: 100 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 100, suggestedKbId: 42 }],
        },
      }
    )
    const state = wrapper.vm.$.setupState
    state.knowledge = { id: 42, name: 'KB-001', subject: 'How to fix' }
    state.handleSuggestedItemSelect()
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('insert')[0][0]).toEqual({
      id: 42,
      name: 'KB-001',
      subject: 'How to fix',
    })
  })
})
