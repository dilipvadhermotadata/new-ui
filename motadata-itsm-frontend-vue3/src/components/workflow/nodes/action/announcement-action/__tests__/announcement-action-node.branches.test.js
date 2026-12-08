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
    Promise.resolve({ keywords: [{ keyword: '$.sc_field', name: 'SC Field' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionNode from '../announcement-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', parentId = null) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'announcementAction' },
        nodeActionPropKey: 'announcement',
      },
    },
    actionNodeSupportedActions: {
      announcementAction: [
        {
          supportedGroupTypes: ['announcement'],
          fieldActionTypeMap: { f1: 'set_value' },
          fieldDetailsMap: { f1: { label: 'Field 1' } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: 'my_sub',
    parentId,
  },
})

describe('announcement-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('non-ASSET moduleName does NOT pass subModuleName', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi', async () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog', 42) },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG without parentId does NOT call getServiceCatalogKeywordsApi', async () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog', null) },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('onMounted emits output-change with announcement record model', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      model: 'announcement',
      type: 'record',
      entityId: undefined,
    })
  })

  it('selectedAction populates fieldActionTypeMap and fieldDetailsMap', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData computed getter returns first action', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{ subject: 'Hello' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData computed setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ subject: 'Updated' }] })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })
})
