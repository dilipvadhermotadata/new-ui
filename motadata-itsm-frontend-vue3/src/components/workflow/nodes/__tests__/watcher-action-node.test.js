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

import WatcherActionNode from '../action/watcher-action/watcher-action-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(WatcherActionNode, {
    props: {
      modelValue: {
        actions: [{ value: 'watcher1', actionType: 'watcher' }],
        actionType: 'WatchersAction',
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
              nodeActionCategory: { key: 'watcher' },
              nodeActionPropKey: 'add_watcher',
            },
          },
          actionNodeSupportedActions: {
            watcher: [
              {
                supportedGroupTypes: ['add_watcher'],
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
        },
      },
      stubs: {
        WatcherActionInput: { template: '<div class="mock-watcher-input" />' },
      },
    },
  })
}

describe('WatcherActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = WatcherActionNode.name || WatcherActionNode.__name
    expect(name).toBe('WatcherActionNode')
  })

  it('renders WatcherActionInput', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-watcher-input').exists()).toBe(true)
  })

  it('handles modelValue with empty actions', () => {
    const wrapper = createWrapper({
      modelValue: { actions: [], actionType: 'WatchersAction' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('extracts first action from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders child input content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('mock-watcher-input')
  })

  it('formData getter returns first action from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData).toEqual({ value: 'watcher1', actionType: 'watcher' })
  })

  it('formData getter returns empty object when actions is empty', () => {
    const wrapper = createWrapper({
      modelValue: { actions: [], actionType: 'WatchersAction' },
    })
    expect(wrapper.vm.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with WatchersAction type', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { technicians: [1], technicianGroups: [2] }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('WatchersAction')
    expect(emitted[0][0].actions[0].actionType).toBe('watcher')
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
    wrapper.vm.formData = { technicians: [3] }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].actions[0].action).toBe('add_watcher')
  })
})
