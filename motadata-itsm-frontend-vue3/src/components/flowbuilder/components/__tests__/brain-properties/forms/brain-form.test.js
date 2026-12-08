import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetUtilityActionSupportedValueDataApi = vi.fn()
vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getUtilityActionSupportedValueDataApi: (...args) =>
    mockGetUtilityActionSupportedValueDataApi(...args),
}))

vi.mock('@/state/keyword/api', () => ({
  TransformKeyword: vi.fn((k) => ({ ...k, group: k.groupName })),
}))

import BrainForm from '../../../brain-properties/forms/brain-form.vue'

const mountComponent = (props = {}) =>
  shallowMount(BrainForm, {
    props: {
      modelValue: { name: 'Form', variableName: 'var_form' },
      chatFlowData: { id: 5 },
      ...props,
    },
  })

describe('BrainForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUtilityActionSupportedValueDataApi.mockResolvedValue([])
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('calls getUtilityActionSupportedValueDataApi on mount with chatFlowData id', async () => {
    mountComponent({ chatFlowData: { id: 42 } })
    await flushPromises()
    expect(mockGetUtilityActionSupportedValueDataApi).toHaveBeenCalledWith(42)
  })

  it('does not call API when chatFlowData id is 0/falsy', async () => {
    mountComponent({ chatFlowData: { id: 0 } })
    await flushPromises()
    expect(mockGetUtilityActionSupportedValueDataApi).not.toHaveBeenCalled()
  })

  it('groups available keywords by group field after API response', async () => {
    mockGetUtilityActionSupportedValueDataApi.mockResolvedValueOnce([
      { groupName: 'g1', name: 'kw1', wrappedKey: '{{kw1}}' },
      { groupName: 'g2', name: 'kw2', wrappedKey: '{{kw2}}' },
      { groupName: 'g1', name: 'kw3', wrappedKey: '{{kw3}}' },
    ])
    const wrapper = mountComponent({ chatFlowData: { id: 7 } })
    await flushPromises()
    const grouped = wrapper.vm.$.setupState.availableKeywords
    expect(grouped.g1).toHaveLength(2)
    expect(grouped.g2).toHaveLength(1)
  })

  it('coerces chatFlowData.id to number', async () => {
    mountComponent({ chatFlowData: { id: '15' } })
    await flushPromises()
    expect(mockGetUtilityActionSupportedValueDataApi).toHaveBeenCalledWith(15)
  })

  it('accepts inProgress prop', () => {
    const wrapper = mountComponent({ inProgress: true })
    expect(wrapper.props('inProgress')).toBe(true)
  })

  it('defaults inProgress to false', () => {
    expect(mountComponent().props('inProgress')).toBe(false)
  })
})
