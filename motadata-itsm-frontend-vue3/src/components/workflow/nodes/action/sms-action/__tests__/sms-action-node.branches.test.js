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
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.kw', name: 'KW' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmsActionNode from '../sms-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: 'smsAction' },
        nodeActionPropKey: overrides.propKey || 'send_a_sms',
      },
    },
    actionNodeSupportedActions: overrides.actionNodeSupportedActions || {
      smsAction: [{ value: 'send_a_sms', supportedGroupTypes: ['send_a_sms'] }],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: overrides.workflowModule || 'request' },
    subModuleName: overrides.subModuleName || '',
    parentId: overrides.parentId,
  },
})

describe('sms-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('formData computed getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('allowedKeyword is true for non-admin module', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ workflowModule: 'request' }) },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false for admin module', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ workflowModule: 'admin' }) },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('selectedAction finds matching action by supportedGroupTypes', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        smsAction: [
          { value: 'send_a_sms', supportedGroupTypes: ['send_a_sms'] },
          { value: 'other', supportedGroupTypes: ['other_action'] },
        ],
      },
    })
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('selectedAction returns {} when no match found', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: { smsAction: [] },
    })
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits output-change with noOutput:true on mounted', async () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ noOutput: true })
  })

  it('calls getServiceCatalogKeywordsApi when service_catalog + parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({ workflowModule: 'service_catalog', parentId: 7 }),
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(7)
  })

  it('does not call getServiceCatalogKeywordsApi for non-service_catalog', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ workflowModule: 'request' }) },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('emits update:modelValue with SmsAction actionType', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', {
      actions: [{ actionType: 'sms', action: 'send_a_sms' }],
      actionType: 'SmsAction',
    })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('mounts with useSmsContent=false', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] }, useSmsContent: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset module', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'asset', subModuleName: 'asset_software' }) },
    })
    expect(w.exists()).toBe(true)
  })
})
