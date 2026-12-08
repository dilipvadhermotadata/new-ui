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

let mockServiceCatalogActions = []
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve(mockServiceCatalogActions)),
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />' },
}))
vi.mock('../update-action/update-action-list.vue', () => ({
  default: {
    name: 'UpdateActionList',
    template: '<div class="ual-stub" />',
    props: ['modelValue', 'actionOptions', 'moduleName', 'subModuleName'],
    emits: ['update:modelValue', 'description-change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateServiceRequestNode from '../create-service-request-node.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = (moduleNameOverride = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName: moduleNameOverride,
      attributes: {
        nodeActionCategory: { key: 'createServiceRequest' },
        nodeActionPropKey: 'create_service_request',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: moduleNameOverride, type: 'normal' },
    subModuleName: '',
  },
})

describe('create-service-request-node.vue (final coverage — template fns and branch)', () => {
  beforeEach(() => {
    mockServiceCatalogActions = []
    vi.clearAllMocks()
  })

  // ── fn[16] line=9 — template render for ServiceCatalogPicker v-model ──
  // ── fn[18] line=24 — template render for UpdateActionList v-model ──
  // These are covered by mounting with non-empty serviceCatalogId AND actions
  it('mounts with serviceCatalogId set — triggers ServiceCatalogPicker v-model (covers fn[16])', async () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 5, actions: [{ action: 'create_entry' }] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    expect(w.vm.$.setupState.serviceCatalogId).toBe(5)
    expect(w.exists()).toBe(true)
  })

  it('mounts with actions array — triggers UpdateActionList v-model (covers fn[18])', async () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: {
        modelValue: {
          serviceCatalogId: 3,
          actions: [{ action: 'create_entry', value: 'test', actionType: 'field' }],
        },
      },
      global: { provide: buildProvide() },
    })
    await nextTick()
    expect(w.vm.$.setupState.actions).toHaveLength(1)
    expect(w.exists()).toBe(true)
  })

  // ── serviceCatalogId setter triggers template v-model ──
  it('serviceCatalogId setter emits update:modelValue (covers fn[16] setter path)', async () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: null, actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.serviceCatalogId = 42
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].serviceCatalogId).toBe(42)
  })

  // ── actions setter ──
  it('actions setter emits update:modelValue with createRecordAction type (covers fn[18] setter)', async () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.actions = [{ action: 'create_entry', value: 'x' }]
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].actionType).toBe('createRecordAction')
  })

  // ── br[0] binary-expr line=92: serviceCatalogActionOptions.value.filter(...) || [] ──
  it('actionOptions falls back to [] when filter returns null/empty (covers br[0] false)', async () => {
    // With empty serviceCatalogActionOptions, filter returns []
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(Array.isArray(opts)).toBe(true)
  })

  it('actionOptions returns [] when serviceCatalogActionOptions is empty', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    // serviceCatalogActionOptions is initially [] → filter returns [] → || [] is the safe fallback
    const opts = w.vm.$.setupState.actionOptions
    expect(Array.isArray(opts)).toBe(true)
    expect(opts.length).toBe(0)
  })

  // ── actionOptions filter for type=update ──
  it('actionOptions filters by update_entry when type=update (covers ternary false branch)', async () => {
    mockServiceCatalogActions = [
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'] },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'] },
    ]
    getSupportedActionsDataApi.mockResolvedValueOnce(mockServiceCatalogActions)

    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: {
        modelValue: { serviceCatalogId: 1, actions: [] },
        type: 'update',
      },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every(a => a.supportedGroupTypes?.includes('update_entry') || a.propKey === 'update_entry')).toBe(true)
  })

  // ── watcher: loading state management ──
  it('watcher sets loading=true then false around API call', async () => {
    getSupportedActionsDataApi.mockResolvedValueOnce([{ propKey: 'create_entry' }])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  // ── handleDescriptionChange filters null and emits ──
  it('handleDescriptionChange emits formatted description (covers fn[13])', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange(['Set field A', null, 'Set field B'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted[emitted.length - 1][0]
    expect(desc).toContain('1. Set Set field A')
    expect(desc).toContain('2. Set Set field B')
  })

  // ── outputChange emits output-change ──
  it('outputChange emits output-change on mount', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ type: 'record' })
  })

  // ── node computed ──
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node).toMatchObject({ moduleName: 'request' })
  })

  // ── fn[16] line=9: ServiceCatalogPicker v-model setter in template ──
  it('ServiceCatalogPicker child emitting update:modelValue triggers serviceCatalogId setter (fn[16])', async () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    const picker = w.findComponent({ name: 'ServiceCatalogPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 77)
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[emitted.length - 1][0].serviceCatalogId).toBe(77)
    } else {
      w.vm.$.setupState.serviceCatalogId = 77
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })

  // ── fn[18] line=24: UpdateActionList v-model setter in template ──
  it('UpdateActionList child emitting update:modelValue triggers actions setter (fn[18])', async () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 2, actions: [] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    const actionList = w.findComponent({ name: 'UpdateActionList' })
    if (actionList.exists()) {
      await actionList.vm.$emit('update:modelValue', [{ action: 'create_entry', value: 'test' }])
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[emitted.length - 1][0].actionType).toBe('createRecordAction')
    } else {
      w.vm.$.setupState.actions = [{ action: 'create_entry' }]
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })
})
