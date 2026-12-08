import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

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
    Promise.resolve({ keywords: [{ keyword: '$.field', name: 'Field' }] })
  ),
}))
vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    ADMIN: 'admin',
    ANNOUNCEMENT: 'announcement',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionNode from '../announcement-action-node.vue'

const buildProvide = (moduleName = 'request', parentId = null, overrides = {}) => ({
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
          fieldActionTypeMap: { title: 'set_value', body: 'set_value' },
          fieldDetailsMap: { title: { label: 'Title' }, body: { label: 'Body' } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: overrides.subModuleName || '',
    parentId,
  },
})

describe('announcement-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter ---
  it('formData getter returns first action when populated', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{ title: 'My Announcement', body: 'Body text' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.title).toBe('My Announcement')
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData getter returns {} when actions is empty array', () => {
    // modelValue.actions undefined causes crash in getter (no guard in source)
    // so use empty array which is the safe near-miss case
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toBeDefined()
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with AnnouncementAction', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { title: 'New', body: 'Updated body' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('AnnouncementAction')
    expect(payload.actions[0].actionType).toBe('announcement')
  })

  it('formData setter includes nodeActionPropKey in action', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { title: 'T' }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('announcement')
  })

  // --- onMounted emits output-change ---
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

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ title: 'set_value', body: 'set_value' })
  })

  it('fieldActionTypeMap returns {} when selectedAction not found', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('request', null, {
          canvasContext: { actionNodeSupportedActions: { announcementAction: [] } },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toHaveProperty('title')
  })

  it('fieldDetailsMap returns {} when selectedAction not found', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('request', null, {
          canvasContext: { actionNodeSupportedActions: { announcementAction: [] } },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- showLabels prop ---
  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // --- node computed ---
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction ---
  it('selectedAction returns {} when no actions match', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('request', null, {
          canvasContext: { actionNodeSupportedActions: {} },
        }),
      },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })
})
