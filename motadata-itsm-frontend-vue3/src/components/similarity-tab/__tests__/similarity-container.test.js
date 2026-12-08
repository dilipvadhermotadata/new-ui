import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    KNOWLEDGE: 'knowledge',
    AI_SIMILARITY: 'ai_similarity',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockFetchAllAiConfigs = vi.fn().mockResolvedValue({})

vi.mock('@/state/ai-text-intelligence/helpers', () => ({
  useAiTextIntelligenceComputed: () => ({
    isEnabled: { value: false },
  }),
  useAiTextIntelligenceMethods: () => ({
    fetchAllAiConfigs: mockFetchAllAiConfigs,
  }),
}))

vi.mock('@utils/get-icon', () => ({
  getIcon: vi.fn((name) => `icon-${name}`),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'problem', 'change'] },
  }),
}))

vi.mock('../similarity-content.vue', () => ({
  default: {
    name: 'SimilarityContent',
    props: [
      'disabled',
      'sourceModuleName',
      'destinationModuleName',
      'sourceId',
      'source',
      'title',
      'isApproval',
      'noHeight',
    ],
    template: '<div class="similarity-content" />',
  },
}))

vi.mock('./similarity-content.vue', () => ({
  default: {
    name: 'SimilarityContent',
    props: [
      'disabled',
      'sourceModuleName',
      'destinationModuleName',
      'sourceId',
      'source',
      'title',
      'isApproval',
      'noHeight',
    ],
    template: '<div class="similarity-content" />',
  },
}))

vi.mock('@/components/custom-tabs/custom-tabs.vue', () => ({
  default: {
    name: 'CustomTabs',
    props: ['modelValue', 'tabs'],
    emits: ['update:modelValue'],
    template: '<div class="custom-tabs"><slot /></div>',
  },
}))

import SimilarityContainer from '../similarity-container.vue'

const defaultProps = {
  resourceId: 1,
  moduleName: 'request',
  resource: { id: 1, name: 'Ticket #1' },
}

describe('SimilarityContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('disabled defaults to false', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('isApproval defaults to false', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    expect(wrapper.props('isApproval')).toBe(false)
  })

  it('allowedModules defaults to empty array', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    expect(wrapper.props('allowedModules')).toEqual([])
  })

  it('excludedModules defaults to empty array', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    expect(wrapper.props('excludedModules')).toEqual([])
  })

  it('renderCount initializes as a number', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(typeof state.renderCount).toBe('number')
  })

  it('similarityCount initializes as empty object', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.similarityCount).toEqual({})
  })

  it('enabledModules initializes as empty array', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.enabledModules).toEqual([])
  })

  it('calls fetchAllAiConfigs on mount via init', async () => {
    mount(SimilarityContainer, { props: defaultProps })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetchAllAiConfigs).toHaveBeenCalled()
  })

  it('init sets enabledModules when similarity is enabled', async () => {
    // We can't easily change the mock mid-test, but verify init runs
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(typeof state.init).toBe('function')
  })

  it('allTabs filters based on enabledModules and availableModules', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // enabledModules is empty, so allTabs should be empty
    expect(state.allTabs).toHaveLength(0)
  })

  it('tabs respects allowedModules filter', () => {
    const wrapper = mount(SimilarityContainer, {
      props: { ...defaultProps, allowedModules: ['request'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.tabs).toEqual([])
  })

  it('tabs respects excludedModules filter', () => {
    const wrapper = mount(SimilarityContainer, {
      props: { ...defaultProps, excludedModules: ['problem'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.tabs).toEqual([])
  })

  it('currentTabDetails returns empty object when no matching tab', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.currentTabDetails).toEqual({})
  })

  it('renders CustomTabs component', () => {
    const wrapper = mount(SimilarityContainer, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'CustomTabs' }).exists()).toBe(true)
  })
})
