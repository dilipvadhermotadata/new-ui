import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const { mockGetDecisionQual } = vi.hoisted(() => ({
  mockGetDecisionQual: vi
    .fn()
    .mockResolvedValue({ qualifications: [{ key: 'q1', text: 'Status is Open' }] }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../brain-properties/forms/utility-properties-form.vue', () => ({
  default: {
    name: 'UtilityPropertyForm',
    template: '<div><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div />',
    props: ['modelValue', 'operators', 'moduleName', 'maxAllowedGroups', 'qualificationOptions'],
  },
}))
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getSupportedDecisionQualApi: mockGetDecisionQual,
}))

import UtilityDecision from '../../brain-properties/utility-decision.vue'

describe('UtilityDecisionBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UtilityDecision, {
      props: {
        modelValue: { qualifications: { operators: 'and' } },
        chatFlowData: { id: '7' },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getSupportedDecisionQualApi on mount', async () => {
    shallowMount(UtilityDecision, {
      props: {
        modelValue: { qualifications: { operators: 'and' } },
        chatFlowData: { id: '7' },
      },
    })
    await flushPromises()
    expect(mockGetDecisionQual).toHaveBeenCalledWith('7')
  })

  it('qualificationOptions populated after API call', async () => {
    const wrapper = shallowMount(UtilityDecision, {
      props: {
        modelValue: { qualifications: { operators: 'and' } },
        chatFlowData: { id: '7' },
      },
    })
    await flushPromises()
    expect(wrapper.vm.$.setupState.qualificationOptions).toHaveLength(1)
  })

  it('emits submit', () => {
    const wrapper = shallowMount(UtilityDecision, {
      props: {
        modelValue: { qualifications: { operators: 'and' } },
        chatFlowData: { id: '7' },
      },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })
})
