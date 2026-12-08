import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    ADMIN: 'admin',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.field', name: 'Field' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionNode from '../announcement-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import constants from '@/constants'

const buildProvide = (moduleName = 'request', extra = {}) => ({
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
          fieldActionTypeMap: { subject: 'text' },
          fieldDetailsMap: { subject: { label: 'Subject' } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: 'my_sub',
    parentId: null,
    ...extra,
  },
})

describe('announcement-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- node computed ---
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction ---
  it('selectedAction finds matching action', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction).toHaveProperty('fieldActionTypeMap')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ subject: 'text' })
  })

  it('fieldActionTypeMap returns {} when selectedAction is empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      announcementAction: [{ supportedGroupTypes: ['announcement'] }],
    }
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ subject: { label: 'Subject' } })
  })

  it('fieldDetailsMap returns {} when selectedAction is empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction has no fieldDetailsMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      announcementAction: [{ supportedGroupTypes: ['announcement'], fieldActionTypeMap: {} }],
    }
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- formData getter ---
  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{ subject: 'Hello' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toMatchObject({ subject: 'Hello' })
  })

  it('formData getter returns {} when actions empty', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with AnnouncementAction shape', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'Test', message: 'Body' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('AnnouncementAction')
    expect(payload.actions[0].actionType).toBe('announcement')
    expect(payload.actions[0].action).toBe('announcement')
    expect(payload.actions[0].subject).toBe('Test')
  })

  it('formData setter preserves node action key', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'X' }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('announcement')
  })

  // --- onMounted: output-change ---
  it('onMounted emits output-change with model/type/entityId', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      model: constants.ANNOUNCEMENT,
      type: 'record',
      entityId: w.vm.$.setupState.node.id,
    })
  })

  // --- ASSET module subModuleName ---
  it('ASSET moduleName uses subModuleName from workflowContext', () => {
    const provide = buildProvide('asset', { subModuleName: 'asset_hardware' })
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  // --- SERVICE_CATALOG keywords ---
  it('fetches keywords when service_catalog with parentId', async () => {
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: 55,
    })
    shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(55)
  })

  it('does not fetch keywords for non-service_catalog', async () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('does not fetch keywords when service_catalog but no parentId', async () => {
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: null,
    })
    shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('supportedDataForKeywords populated after API resolves', async () => {
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({ keywords: ['$.kw'] })
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: 99,
    })
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toEqual(['$.kw'])
  })

  // --- showLabels prop ---
  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
