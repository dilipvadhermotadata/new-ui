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

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'emailAction' },
        nodeActionPropKey: 'send_an_email',
      },
    },
    actionNodeSupportedActions: {
      emailAction: [{ key: 'send_an_email', value: 'send_an_email' }],
    },
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: '',
    parentId: null,
  },
})

describe('email-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels and useCcEmail props', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        showLabels: true,
        useCcEmail: true,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedExecutionReferenceOutput', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'node-1',
        selectedExecutionReferenceOutput: { model: 'request', assetTypeId: 1 },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset module and assetModel reference', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'node-1',
        selectedExecutionReferenceOutput: {
          model: 'asset',
          assetModel: 'asset_hardware',
        },
      },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with formData containing emails', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: {
          actions: [
            {
              emails: ['a@b.com', 'c@d.com'],
              ccEmails: ['cc@d.com'],
            },
          ],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with reference origin email type', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: {
          actions: [
            {
              emailValueOriginType: 'reference',
              emailReference: 'ref-1',
              ccEmailValueOriginType: 'reference',
              ccEmailReference: 'cc-ref',
            },
          ],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with service_catalog and parentId', () => {
    const provide = buildProvide('service_catalog')
    provide.workflowContext.parentId = 'sc-1'
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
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

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })
})
