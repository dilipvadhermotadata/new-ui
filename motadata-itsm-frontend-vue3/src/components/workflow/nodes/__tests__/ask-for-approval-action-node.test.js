import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@utils/id', () => ({
  generateId: () => 'mock-guid',
}))

import AskForApprovalActionNode, {
  getDefaultStage,
} from '../action/ask-for-approval-action/ask-for-approval-action-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(AskForApprovalActionNode, {
    props: {
      modelValue: {
        actions: [
          {
            stages: [
              {
                guid: 'g1',
                subject: 'Approve',
                description: 'Please approve',
                approvalType: 'unanimous',
                users: [{ guid: 'u1', value: [], valueOriginType: 'direct' }],
                technicianGroups: [{ guid: 'tg1', value: [], valueOriginType: 'direct' }],
                requesterGroups: [{ guid: 'rg1', value: [], valueOriginType: 'direct' }],
              },
            ],
          },
        ],
        actionType: 'ManualApprovalAction',
      },
      ...propsOverrides,
    },
    global: {
      stubs: {
        AskForApprovalStages: { template: '<div class="mock-stages" />' },
      },
    },
  })
}

describe('AskForApprovalActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.ask-for-approval-node').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = AskForApprovalActionNode.name || AskForApprovalActionNode.__name
    expect(name).toBe('AskForApprovalActionNode')
  })

  it('renders AskForApprovalStages', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-stages').exists()).toBe(true)
  })

  it('emits output-change on mount with approval model', () => {
    const wrapper = createWrapper()
    expect(wrapper.emitted('output-change')).toBeTruthy()
    expect(wrapper.emitted('output-change')[0][0]).toEqual({ model: 'approval', type: 'record' })
  })

  it('formData getter returns first action from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData.stages).toBeDefined()
    expect(wrapper.vm.formData.stages[0].subject).toBe('Approve')
  })

  it('formData getter returns default when actions have no stages', () => {
    const wrapper = createWrapper({
      modelValue: {
        actions: [{ stages: [] }],
        actionType: 'ManualApprovalAction',
      },
    })
    const data = wrapper.vm.formData
    expect(data.stages).toBeDefined()
    expect(data.stages.length).toBe(1)
  })

  it('formData getter returns default when actions is empty', () => {
    const wrapper = createWrapper({
      modelValue: {
        actions: [],
        actionType: 'ManualApprovalAction',
      },
    })
    const data = wrapper.vm.formData
    expect(data.stages).toBeDefined()
    expect(data.stages.length).toBe(1)
  })

  it('formData setter emits update:modelValue with ManualApprovalAction type', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { stages: [{ guid: 'g2', subject: 'New' }] }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('ManualApprovalAction')
    expect(emitted[0][0].actions[0].actionType).toBe('manual_approval')
  })

  it('getDefaultStage returns a stage with all required fields', () => {
    const stage = getDefaultStage()
    expect(stage.guid).toBeDefined()
    expect(stage.subject).toBe('')
    expect(stage.description).toBe('')
    expect(stage.approvalType).toBe('unanimous')
    expect(stage.users).toHaveLength(1)
    expect(stage.technicianGroups).toHaveLength(1)
    expect(stage.requesterGroups).toHaveLength(1)
  })

  it('handles null modelValue', () => {
    const wrapper = createWrapper({
      modelValue: { actions: null, actionType: 'ManualApprovalAction' },
    })
    const data = wrapper.vm.formData
    expect(data.stages).toBeDefined()
  })
})
