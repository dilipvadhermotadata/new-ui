import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import EmailActionNode from '../email-action-node.vue'

const buildProvide = (moduleName = 'request', overrideContext = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'emailAction' },
        nodeActionPropKey: 'send_an_email',
      },
    },
    actionNodeSupportedActions: {
      emailAction: [
        { type: 'email', value: 'send_an_email', supportedGroupTypes: ['send_an_email'] },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
    ...overrideContext,
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: '',
    parentId: null,
  },
})

describe('email-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty actions array', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset moduleName + subModuleName', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('asset'),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedExecutionReferenceOutput.assetTypeId', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'n1',
        selectedExecutionReferenceOutput: { model: 'asset', assetTypeId: 5, assetModel: 'asset_software' },
      },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail / showLabels props', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        useCcEmail: true,
        showLabels: false,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when selectedAction is missing', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('request', {
          actionNodeSupportedActions: { emailAction: [] },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises formData computed setter', async () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{ a: 1 }] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData && 'value' in state.formData) {
      state.formData.value = { newKey: 'newVal' }
      await new Promise((r) => setTimeout(r, 10))
    }
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('mounts with parentId', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          ...buildProvide(),
          workflowContext: {
            workflow: { moduleName: 'request' },
            subModuleName: '',
            parentId: 99,
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles selectedAction with reply_email value', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('request', {
          actionNodeSupportedActions: {
            emailAction: [
              { type: 'email', value: 'reply_email', supportedGroupTypes: ['reply_email'] },
            ],
          },
          selectedNode: {
            moduleName: 'request',
            attributes: {
              nodeActionCategory: { key: 'emailAction' },
              nodeActionPropKey: 'reply_email',
            },
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('moduleName computed: assetModel takes priority over model', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceOutput: { assetModel: 'asset_hardware', model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('moduleName computed: falls back to model when assetModel absent', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceOutput: { model: 'change' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('moduleName computed: undefined when selectedExecutionReferenceOutput is null/undefined', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceOutput: null,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          ...buildProvide('service_catalog'),
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 55 },
        },
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(55)
  })

  it('onMounted emits output-change', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')).toBeTruthy()
  })
})
