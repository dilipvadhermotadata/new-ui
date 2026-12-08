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

import CrossModuleActionNode from '../action/cross-module-action/cross-module-action-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(CrossModuleActionNode, {
    props: {
      modelValue: {
        actions: [{ qualifications: { groups: [], operators: [] } }],
        actionType: 'CrossModuleAction',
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
              nodeActionCategory: { key: 'cross_module' },
              nodeActionPropKey: 'create_ticket',
            },
          },
          actionNodeSupportedActions: {
            cross_module: [
              {
                supportedGroupTypes: ['create_ticket'],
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
        CrossModuleActionInput: { template: '<div class="mock-input" />' },
      },
    },
  })
}

describe('CrossModuleActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = CrossModuleActionNode.name || CrossModuleActionNode.__name
    expect(name).toBe('CrossModuleActionNode')
  })

  it('renders CrossModuleActionInput', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-input').exists()).toBe(true)
  })

  it('emits output-change on mount', () => {
    const wrapper = createWrapper()
    expect(wrapper.emitted('output-change')).toBeTruthy()
    expect(wrapper.emitted('output-change')[0][0]).toEqual({ noOutput: true })
  })

  it('renders child input content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('mock-input')
  })

  it('formData getter returns first action from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData).toEqual({ qualifications: { groups: [], operators: [] } })
  })

  it('formData getter returns default when actions is empty', () => {
    const wrapper = createWrapper({
      modelValue: { actions: [], actionType: 'CrossModuleAction' },
    })
    expect(wrapper.vm.formData).toEqual({ qualifications: { groups: [], operators: [] } })
  })

  it('formData setter emits update:modelValue with CrossModuleAction type', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { targetModule: 'asset', qualifications: { groups: [], operators: [] } }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('CrossModuleAction')
    expect(emitted[0][0].actions[0].actionType).toBe('cross_module')
  })

  it('selectedAction resolves from actionNodeSupportedActions', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.selectedAction).toBeDefined()
  })

  it('fieldActionTypeMap returns empty object', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns empty object', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.fieldDetailsMap).toEqual({})
  })

  it('formData setter includes action from node attributes', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { targetModule: 'problem' }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].actions[0].action).toBe('create_ticket')
  })

  it('node computed returns selectedNode from canvasContext', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.node.id).toBe('n1')
  })

  it('selectedAction returns empty object when category not found', () => {
    const wrapper = shallowMount(CrossModuleActionNode, {
      props: {
        modelValue: { actions: [{}], actionType: 'CrossModuleAction' },
      },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              id: 'n1',
              moduleName: 'request',
              attributes: { nodeActionCategory: { key: 'missing' }, nodeActionPropKey: 'x' },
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
        stubs: { CrossModuleActionInput: { template: '<div />' } },
      },
    })
    expect(wrapper.vm.selectedAction).toEqual({})
  })
})
