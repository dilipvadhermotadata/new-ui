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
    ADMIN: 'admin',
  },
}))

import ApiActionNode from '../action/api-action/api-action-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(ApiActionNode, {
    props: {
      modelValue: { method: 'GET', url: '', headers: [], body: '', actions: [{ method: 'GET', url: '' }] },
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            id: 'n1',
            moduleName: 'request',
            attributes: {
              nodeActionPropKey: 'api_action',
              nodeActionCategory: { key: 'request' },
            },
          },
          nodes: [],
          connections: [],
          actionNodeSupportedActions: { request: [] },
        },
        workflowContext: { moduleName: 'request', workflow: { moduleName: 'request', type: 'event_based' }, subModuleName: undefined },
      },
      stubs: {
        FlotoFormItem: { template: '<div class="mock-form-item"><slot /></div>', props: ['label', 'vid', 'rules', 'modelValue'] },
        SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>', props: ['modelValue'] },
        ReferenceFieldSelector: { template: '<div />' },
        MInput: { template: '<input />', props: ['modelValue'] },
        MSelect: { template: '<select />', props: ['modelValue'] },
        MTextarea: { template: '<textarea />', props: ['modelValue'] },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('ApiActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ApiActionNode.name || ApiActionNode.__name
    expect(name).toBeTruthy()
  })

  it('emits output-change on mount with api model', () => {
    const wrapper = createWrapper()
    expect(wrapper.emitted('output-change')).toBeTruthy()
    expect(wrapper.emitted('output-change')[0][0]).toEqual({ model: 'api', type: 'json' })
  })

  it('formData getter returns first action from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData).toEqual({ method: 'GET', url: '' })
  })

  it('formData getter returns empty object when actions is empty', () => {
    const wrapper = createWrapper({
      modelValue: { method: 'GET', url: '', headers: [], body: '', actions: [] },
    })
    expect(wrapper.vm.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with APIAction type', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { method: 'POST', url: 'http://test.com' }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('APIAction')
    expect(emitted[0][0].actions[0].actionType).toBe('api')
  })

  it('allowedKeyword is true for non-admin modules', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.allowedKeyword).toBe(true)
  })

  it('selectedAction resolves from actionNodeSupportedActions', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.selectedAction).toBeDefined()
  })

  it('formData getter returns first action from actions array', () => {
    const wrapper = createWrapper({
      modelValue: { method: 'POST', url: 'http://test.com', headers: [], body: '{}', actions: [{ method: 'POST', url: 'http://test.com' }] },
    })
    expect(wrapper.vm.formData.method).toBe('POST')
    expect(wrapper.vm.formData.url).toBe('http://test.com')
  })

  it('formData setter preserves actionType as APIAction', async () => {
    const wrapper = createWrapper()
    wrapper.vm.formData = { method: 'PUT', url: 'http://example.com', body: '{}' }
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].actionType).toBe('APIAction')
    expect(emitted[0][0].actions[0].method).toBe('PUT')
    expect(emitted[0][0].actions[0].url).toBe('http://example.com')
  })
})
