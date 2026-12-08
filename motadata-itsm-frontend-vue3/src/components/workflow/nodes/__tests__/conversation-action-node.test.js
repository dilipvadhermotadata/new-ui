import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger', action: 'action' },
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn().mockResolvedValue({ keywords: [] }),
}))

import ConversationActionNode from '../action/conversation-action/conversation-action-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(ConversationActionNode, {
    props: {
      modelValue: {
        actions: [{ emails: [], ccEmails: [], subject: '', emailContent: '' }],
        actionType: 'ConversationAction',
      },
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            id: 'n1',
            moduleName: 'request',
            attributes: {
              nodeActionCategory: { key: 'conversation' },
              nodeActionPropKey: 'send_email',
            },
          },
          actionNodeSupportedActions: {
            conversation: [
              {
                supportedGroupTypes: ['send_email'],
                fieldActionTypeMap: {},
                fieldDetailsMap: {},
              },
            ],
          },
          nodes: [],
          connections: [],
        },
        workflowContext: {
          moduleName: 'request',
          workflow: { moduleName: 'request' },
          parentId: null,
          subModuleName: undefined,
        },
      },
      stubs: {
        ConversationActionInput: { template: '<div class="mock-conversation-input" />' },
      },
    },
  })
}

describe('ConversationActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ConversationActionNode.name || ConversationActionNode.__name
    expect(name).toBe('ConversationActionNode')
  })

  it('renders ConversationActionInput', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-conversation-input').exists()).toBe(true)
  })

  it('emits output-change on mount', () => {
    const wrapper = createWrapper()
    expect(wrapper.emitted('output-change')).toBeTruthy()
    expect(wrapper.emitted('output-change')[0][0]).toEqual({ noOutput: true })
  })

  it('renders child input content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('mock-conversation-input')
  })

  it('formData getter returns first action from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData).toEqual({ emails: [], ccEmails: [], subject: '', emailContent: '' })
  })

  it('formData getter returns default when actions is empty', () => {
    const wrapper = createWrapper({
      modelValue: { actions: [], actionType: 'ConversationAction' },
    })
    expect(wrapper.vm.formData).toEqual({ emails: [], ccEmails: [], subject: '', emailContent: '' })
  })

  it('formData setter emits update:modelValue with ConversationAction type', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = {
      emails: ['test@test.com'],
      ccEmails: [],
      subject: 'Test',
      emailContent: 'Body',
    }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('ConversationAction')
    expect(emitted[0][0].actions[0].actionType).toBe('conversation')
  })

  it('selectedAction resolves from actionNodeSupportedActions', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.selectedAction).toBeDefined()
  })

  it('fieldActionTypeMap returns empty object from selectedAction', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns empty object from selectedAction', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.fieldDetailsMap).toEqual({})
  })

  it('formData setter includes action from node attributes', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { emails: ['a@b.com'] }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].actions[0].action).toBe('send_email')
  })

  it('node computed returns selectedNode from canvasContext', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.node.id).toBe('n1')
    expect(wrapper.vm.node.moduleName).toBe('request')
  })

  it('selectedAction returns empty object when no matching action', () => {
    const wrapper = shallowMount(ConversationActionNode, {
      props: {
        modelValue: { actions: [{}], actionType: 'ConversationAction' },
      },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              id: 'n1',
              moduleName: 'request',
              attributes: {
                nodeActionCategory: { key: 'nonexistent' },
                nodeActionPropKey: 'send_email',
              },
            },
            actionNodeSupportedActions: {},
            nodes: [],
            connections: [],
          },
          workflowContext: {
            moduleName: 'request',
            workflow: { moduleName: 'request' },
            parentId: null,
            subModuleName: undefined,
          },
        },
        stubs: { ConversationActionInput: { template: '<div />' } },
      },
    })
    expect(wrapper.vm.selectedAction).toEqual({})
  })
})
