import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@modules/response-template/response-template-api', () => ({
  getResponseTemplateApi: vi.fn().mockResolvedValue({ id: 1, name: 'Template', content: 'Hello' }),
}))

import SuggestedResponseTemplate from '../suggested-response-template.vue'

const mountComp = (props = {}, provide = {}) =>
  mount(SuggestedResponseTemplate, {
    props: {
      resource: { id: 200 },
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

describe('SuggestedResponseTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes responseTemplate as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.responseTemplate).toEqual({})
  })

  it('suggestedValues returns undefined when no matching field value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toBeUndefined()
  })

  it('suggestedValues returns field value when matching refId and suggestedResponseTemplateId', () => {
    const wrapper = mountComp(
      { resource: { id: 200 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 200, suggestedResponseTemplateId: 55 }],
        },
      }
    )
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toEqual({ refId: 200, suggestedResponseTemplateId: 55 })
  })

  it('suggestedValues returns undefined when no suggestedResponseTemplateId', () => {
    const wrapper = mountComp(
      { resource: { id: 200 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 200 }],
        },
      }
    )
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toBeUndefined()
  })

  it('does not render content when no suggestedResponseTemplateId', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.suggested-item-container').exists()).toBe(false)
  })

  it('handleSuggestedItemSelect emits insert with responseTemplate', () => {
    const wrapper = mountComp(
      { resource: { id: 200 } },
      {
        suggestedFieldValuesContext: {
          suggestedFieldValues: [{ refId: 200, suggestedResponseTemplateId: 55 }],
        },
      }
    )
    const state = wrapper.vm.$.setupState
    state.responseTemplate = { id: 55, name: 'Template', content: 'Hello' }
    state.handleSuggestedItemSelect()
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('insert')[0][0]).toEqual({ id: 55, name: 'Template', content: 'Hello' })
  })
})
