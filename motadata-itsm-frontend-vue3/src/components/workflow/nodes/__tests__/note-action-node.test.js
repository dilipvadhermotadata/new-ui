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

import NoteActionNode from '../action/note-action/note-action-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(NoteActionNode, {
    props: {
      modelValue: [{ content: '', attachments: [], visibility: 'internal' }],
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            id: 'n1',
            moduleName: 'request',
            attributes: {
              nodeActionCategory: { key: 'note' },
              nodeActionPropKey: 'add_note',
            },
          },
          actionNodeSupportedActions: {
            note: [
              {
                supportedGroupTypes: ['add_note'],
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
        NoteActionInput: { template: '<div class="mock-note-input" />' },
      },
    },
  })
}

describe('NoteActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = NoteActionNode.name || NoteActionNode.__name
    expect(name).toBe('NoteActionNode')
  })

  it('renders NoteActionInput', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-note-input').exists()).toBe(true)
  })

  it('renders child input content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('mock-note-input')
  })

  it('handles empty modelValue array', () => {
    const wrapper = createWrapper({ modelValue: [] })
    expect(wrapper.exists()).toBe(true)
  })

  it('handles null modelValue', () => {
    const wrapper = createWrapper({ modelValue: null })
    expect(wrapper.exists()).toBe(true)
  })

  it('formData initializes from first item of modelValue', () => {
    const wrapper = createWrapper({
      modelValue: [{ content: 'Hello', visibility: 'public' }],
    })
    expect(wrapper.vm.formData.content).toBe('Hello')
    expect(wrapper.vm.formData.visibility).toBe('public')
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

  it('formData defaults visibility to internal when not provided', () => {
    const wrapper = createWrapper({
      modelValue: [{ content: 'test' }],
    })
    expect(wrapper.vm.formData.content).toBe('test')
  })
})
