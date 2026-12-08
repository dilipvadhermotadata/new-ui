import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, params) => (params ? `${k}_${JSON.stringify(params)}` : k) }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: vi.fn((route) => ({ href: '/resolved-path' })),
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({
      name: `${mod}-${action}`,
      params: opts?.params || {},
    })),
    router: {
      resolve: vi.fn(() => ({ href: '/module-path' })),
    },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    KNOWLEDGE: 'knowledge',
    REQUEST: 'request',
  },
}))

import SourceCitations from '../SourceCitations.vue'

const mountComp = (props = {}) =>
  mount(SourceCitations, {
    props: {
      sources: [],
      ...props,
    },
  })

describe('SourceCitations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('sources')).toEqual([])
  })

  it('does not render content when sources is empty', () => {
    const wrapper = mountComp({ sources: [] })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toEqual([])
  })

  it('initializes isExpanded as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isExpanded).toBe(false)
  })

  it('processes web citations correctly', () => {
    const wrapper = mountComp({
      sources: [{ sourceType: 'web', url: 'https://example.com', entityName: 'Example' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toHaveLength(1)
    expect(state.processedCitations[0].type).toBe('web')
    expect(state.processedCitations[0].label).toBe('Example')
    expect(state.processedCitations[0].icon).toBe('globe')
    expect(state.processedCitations[0].image).toContain('gstatic.com')
  })

  it('processes knowledge citations correctly', () => {
    const wrapper = mountComp({
      sources: [{ sourceType: 'knowledge', entityId: 10, entityName: 'KB Article' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toHaveLength(1)
    expect(state.processedCitations[0].type).toBe('knowledge')
    expect(state.processedCitations[0].label).toBe('KB Article')
    expect(state.processedCitations[0].icon).toBe('lucide-lightbulb')
  })

  it('processes request citations correctly', () => {
    const wrapper = mountComp({
      sources: [{ sourceType: 'request', entityId: 20, entityName: 'Request #20' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toHaveLength(1)
    expect(state.processedCitations[0].type).toBe('request')
    expect(state.processedCitations[0].label).toBe('Request #20')
    expect(state.processedCitations[0].icon).toBe('lucide-ticket')
  })

  it('exposes subject separately for knowledge sources', () => {
    const wrapper = mountComp({
      sources: [
        { sourceType: 'knowledge', entityId: 10, entityName: 'KB-10', subject: 'Reset password' },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations[0].label).toBe('KB-10')
    expect(state.processedCitations[0].subject).toBe('Reset password')
  })

  it('exposes subject separately for request sources', () => {
    const wrapper = mountComp({
      sources: [
        {
          sourceType: 'request',
          entityId: 20,
          entityName: 'REQ-20',
          subject: 'Laptop not booting',
        },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations[0].label).toBe('REQ-20')
    expect(state.processedCitations[0].subject).toBe('Laptop not booting')
  })

  it('leaves subject empty when not provided', () => {
    const wrapper = mountComp({
      sources: [{ sourceType: 'knowledge', entityId: 10, entityName: 'KB Article' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations[0].label).toBe('KB Article')
    expect(state.processedCitations[0].subject).toBe('')
  })

  it('deduplicates citations by sourceType and entityId', () => {
    const wrapper = mountComp({
      sources: [
        { sourceType: 'knowledge', entityId: 10, entityName: 'KB' },
        { sourceType: 'knowledge', entityId: 10, entityName: 'KB Dup' },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toHaveLength(1)
  })

  it('headerCitations returns max 3 when not expanded', () => {
    const wrapper = mountComp({
      sources: [
        { sourceType: 'web', url: 'https://a.com', entityName: 'A' },
        { sourceType: 'web', url: 'https://b.com', entityName: 'B' },
        { sourceType: 'web', url: 'https://c.com', entityName: 'C' },
        { sourceType: 'web', url: 'https://d.com', entityName: 'D' },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(state.headerCitations).toHaveLength(3)
  })

  it('headerCitations returns all when expanded', () => {
    const wrapper = mountComp({
      sources: [
        { sourceType: 'web', url: 'https://a.com', entityName: 'A' },
        { sourceType: 'web', url: 'https://b.com', entityName: 'B' },
        { sourceType: 'web', url: 'https://c.com', entityName: 'C' },
        { sourceType: 'web', url: 'https://d.com', entityName: 'D' },
      ],
    })
    const state = wrapper.vm.$.setupState
    state.isExpanded = true
    expect(state.headerCitations).toHaveLength(4)
  })

  it('handles web source with invalid URL gracefully', () => {
    const wrapper = mountComp({
      sources: [{ sourceType: 'web', url: 'not-a-url', entityName: 'Bad URL' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toHaveLength(1)
    expect(state.processedCitations[0].image).toBeNull()
  })

  it('returns null for unknown source types', () => {
    const wrapper = mountComp({
      sources: [{ sourceType: 'unknown_type', entityId: 99 }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.processedCitations).toHaveLength(0)
  })

  it('handleClick opens web URLs in new tab', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = mountComp({
      sources: [{ sourceType: 'web', url: 'https://example.com', entityName: 'Ex' }],
    })
    const state = wrapper.vm.$.setupState
    state.handleClick(state.processedCitations[0])
    expect(openSpy).toHaveBeenCalledWith('https://example.com', '_blank')
    openSpy.mockRestore()
  })

  it('handleClick opens internal URLs in new tab', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = mountComp({
      sources: [{ sourceType: 'knowledge', entityId: 10, entityName: 'KB' }],
    })
    const state = wrapper.vm.$.setupState
    state.handleClick(state.processedCitations[0])
    expect(openSpy).toHaveBeenCalledWith('/resolved-path', '_blank')
    openSpy.mockRestore()
  })
})
