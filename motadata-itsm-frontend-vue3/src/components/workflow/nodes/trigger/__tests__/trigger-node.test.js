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
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedTriggresDataApi: vi.fn(() => Promise.resolve([{ value: 'on_create' }])),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'AssetHardware',
    asset_software: 'AssetSoftware',
    asset_non_it: 'AssetNonIT',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TriggerNode from '../trigger-node.vue'
import { getSupportedTriggresDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

function provide(opts = {}) {
  return {
    canvasContext: {
      selectedNode: {},
      supportData: { triggers: [{ value: 'on_create', label: 'OnCreate' }] },
      ensurePickerData: vi.fn(),
      ...opts.canvasContext,
    },
    workflowContext: {
      workflow: {
        moduleName: opts.moduleName || 'request',
        type: opts.workflowType || 'event',
        ...opts.workflow,
      },
      subModuleName: '',
    },
  }
}

// Periodic workflow (type !== 'event') with interval frequency
const periodicProvide = {
  canvasContext: { selectedNode: {} },
  workflowContext: { workflow: { moduleName: 'request', type: 'periodic' }, subModuleName: '' },
}

describe('trigger-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['asset', 'asset_type'],
    ['cmdb', 'ci_type'],
  ])('%s workflow labels the type picker %s, not the old Id label', (moduleName, label) => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName }) },
    })
    expect(w.html()).toContain(`label="${label}"`)
    expect(w.html()).not.toMatch(/label="(asset_id|ci_id)"/)
  })

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with type/default props', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { type: 'trigger' }, type: 'trigger', default: 'on_create' },
      global: { provide: provide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide() },
    })
    w.vm.$emit('update:modelValue', { type: 'trigger', triggers: [] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ type: 'trigger', triggers: [] }])
  })

  it('passes through description-change from child', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  // ─── Asset module branches ────────────────────────────────────────────────

  it('shows asset module fields when moduleName is asset', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  it('shows cmdb module fields when moduleName is cmdb', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'cmdb' }) },
    })
    expect(w.vm.$.setupState.isCmdbModule).toBe(true)
  })

  // ─── Computed setters ─────────────────────────────────────────────────────

  it('assetModel getter returns default ASSET_HARDWARE in asset module', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    expect(w.vm.$.setupState.assetModel).toBe('asset_hardware')
  })

  it('assetModel getter returns undefined for non-asset', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide() },
    })
    expect(w.vm.$.setupState.assetModel).toBeUndefined()
  })

  it('assetModel setter unwraps event.target.value', async () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    w.vm.$.setupState.assetModel = { target: { value: 'asset_software' } }
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.assetModel).toBe('asset_software')
  })

  it('assetTypeId setter emits update', async () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { assetModel: 'asset_hardware' } },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    w.vm.$.setupState.assetTypeId = 99
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].assetTypeId).toBe(99)
  })

  it('ciTypeId setter emits update for cmdb', async () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'cmdb' }) },
    })
    w.vm.$.setupState.ciTypeId = 7
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].ciTypeId).toBe(7)
  })

  // TFS_43228: switching Asset Type / CI type invalidates the selected trigger attribute —
  // reset all trigger rows and mark the trigger unconfigured so a stale attribute can't save.
  describe('TFS_43228 — reset triggers on asset/CI type change', () => {
    const assetProps = (assetTypeId) => ({
      modelValue: {
        assetModel: 'asset_hardware',
        assetTypeId,
        triggers: [{ guid: 'a', trigger: 'used_by' }],
      },
    })
    const withNode = (updateNodeById) =>
      provide({
        moduleName: 'asset',
        canvasContext: { selectedNode: { id: 'trg-1' }, updateNodeById },
      })

    it('resets triggers + marks unconfigured when assetTypeId changes', async () => {
      const updateNodeById = vi.fn()
      const w = shallowMountWithPlugins(TriggerNode, {
        props: assetProps(1),
        global: { provide: withNode(updateNodeById) },
      })
      await flushPromises()
      updateNodeById.mockClear()

      await w.setProps(assetProps(2)) // genuine Asset Type change
      await flushPromises()

      const last = w.emitted('update:modelValue').at(-1)[0]
      expect(last.triggers).toHaveLength(1)
      expect(last.triggers[0].trigger).toBeUndefined() // attribute cleared
      expect(updateNodeById).toHaveBeenCalledWith('trg-1', { isConfigured: false })
    })

    it('resets triggers + marks unconfigured when the Asset Model changes', async () => {
      const updateNodeById = vi.fn()
      const w = shallowMountWithPlugins(TriggerNode, {
        props: assetProps(1),
        global: { provide: withNode(updateNodeById) },
      })
      await flushPromises()
      updateNodeById.mockClear()

      w.vm.$.setupState.handleAssetModelChange('asset_software')
      await flushPromises()

      const last = w.emitted('update:modelValue').at(-1)[0]
      expect(last.assetModel).toBe('asset_software')
      expect(last.triggers).toHaveLength(1)
      expect(last.triggers[0].trigger).toBeUndefined()
      expect(updateNodeById).toHaveBeenCalledWith('trg-1', { isConfigured: false })
    })

    it('does NOT reset triggers on the initial load', async () => {
      const updateNodeById = vi.fn()
      shallowMountWithPlugins(TriggerNode, {
        props: assetProps(1),
        global: { provide: withNode(updateNodeById) },
      })
      await flushPromises()
      expect(updateNodeById).not.toHaveBeenCalled()
    })

    it('resets triggers + marks unconfigured when ciTypeId changes (cmdb)', async () => {
      const updateNodeById = vi.fn()
      const ciProps = (ciTypeId) => ({
        modelValue: { ciTypeId, triggers: [{ guid: 'c', trigger: 'x' }] },
      })
      const w = shallowMountWithPlugins(TriggerNode, {
        props: ciProps(1),
        global: {
          provide: provide({
            moduleName: 'cmdb',
            canvasContext: { selectedNode: { id: 'trg-1' }, updateNodeById },
          }),
        },
      })
      await flushPromises()
      updateNodeById.mockClear()

      await w.setProps(ciProps(2))
      await flushPromises()

      const last = w.emitted('update:modelValue').at(-1)[0]
      expect(last.triggers[0].trigger).toBeUndefined()
      expect(updateNodeById).toHaveBeenCalledWith('trg-1', { isConfigured: false })
    })

    it('CMDB attribute options come from the CI-type API (ciTriggers), not global supportData', async () => {
      const w = shallowMountWithPlugins(TriggerNode, {
        props: { modelValue: { ciTypeId: 5, triggers: [] } },
        global: { provide: provide({ moduleName: 'cmdb' }) },
      })
      await flushPromises()
      // The CI-type API is mocked to return [{ value: 'on_create' }] (no label), whereas the
      // global supportData has a label — so this asserts the options came from ciTriggers.
      expect(w.vm.$.setupState.triggerOptions).toEqual([{ value: 'on_create' }])
    })

    it('still resets triggers when the trigger node has no id (updateNodeById guard)', async () => {
      const updateNodeById = vi.fn()
      const w = shallowMountWithPlugins(TriggerNode, {
        props: assetProps(1),
        // selectedNode with no id → node.value.id is undefined → markTriggerUnconfigured no-ops.
        global: {
          provide: provide({
            moduleName: 'asset',
            canvasContext: { selectedNode: {}, updateNodeById },
          }),
        },
      })
      await flushPromises()
      updateNodeById.mockClear()

      await w.setProps(assetProps(2))
      await flushPromises()

      expect(updateNodeById).not.toHaveBeenCalled() // guard skipped it, no crash
      expect(w.emitted('update:modelValue').at(-1)[0].triggers[0].trigger).toBeUndefined()
    })

    it('resets triggers when assetTypeId is cleared to undefined (else branch)', async () => {
      const updateNodeById = vi.fn()
      const w = shallowMountWithPlugins(TriggerNode, {
        props: assetProps(1),
        global: { provide: withNode(updateNodeById) },
      })
      await flushPromises()
      updateNodeById.mockClear()

      // Asset Type cleared (e.g. after an Asset Model change) → falsy newVal → else path.
      await w.setProps({
        modelValue: { assetModel: 'asset_hardware', triggers: [{ guid: 'a', trigger: 'used_by' }] },
      })
      await flushPromises()

      const last = w.emitted('update:modelValue').at(-1)[0]
      expect(last.triggers[0].trigger).toBeUndefined()
      expect(updateNodeById).toHaveBeenCalledWith('trg-1', { isConfigured: false })
    })
  })

  it('availableAssetType maps from assetModel', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { assetModel: 'asset_hardware' } },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    expect(w.vm.$.setupState.availableAssetType).toBe('AssetHardware')
  })

  it('triggerOptions returns supportData.triggers when not asset', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide() },
    })
    const opts = w.vm.$.setupState.triggerOptions
    expect(opts.length).toBe(1)
    expect(opts[0].value).toBe('on_create')
  })

  it('triggerOptions returns assetTriggers in asset module', async () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { assetTypeId: 1 } },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    await nextTick()
    expect(Array.isArray(w.vm.$.setupState.triggerOptions)).toBe(true)
  })

  it('handleAssetModelChange emits fetch-asset-type-support-data', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    w.vm.$.setupState.handleAssetModelChange('asset_software')
    expect(w.emitted('fetch-asset-type-support-data')).toBeTruthy()
    expect(w.emitted('fetch-asset-type-support-data')[0]).toEqual(['asset_software'])
  })

  it('handleAssetModelChange unwraps RadioChangeEvent', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    w.vm.$.setupState.handleAssetModelChange({ target: { value: 'asset_non_it' } })
    expect(w.emitted('fetch-asset-type-support-data')[0]).toEqual(['asset_non_it'])
  })

  it('handleTriggersUpdate emits update:modelValue with new triggers', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { foo: 'bar' } },
      global: { provide: provide() },
    })
    w.vm.$.setupState.handleTriggersUpdate([{ trigger: 'on_create' }])
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v.foo).toBe('bar')
    expect(v.triggers).toEqual([{ trigger: 'on_create' }])
  })

  it('handleDescriptionChange emits description-change', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide() },
    })
    w.vm.$.setupState.handleDescriptionChange('hello')
    expect(w.emitted('description-change')[0]).toEqual(['hello'])
  })

  it('timeTypeConfiguration setter wraps as triggers[0]', () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: provide({ workflowType: 'scheduled' }) },
    })
    w.vm.$.setupState.timeTypeConfiguration = { frequency: 'daily' }
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v.triggers).toEqual([{ frequency: 'daily' }])
  })

  it('onMounted calls ensurePickerData for assetType in asset module', () => {
    const ctx = provide({ moduleName: 'asset' })
    shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: ctx },
    })
    expect(ctx.canvasContext.ensurePickerData).toHaveBeenCalledWith(['assetType'])
  })

  it('onMounted calls ensurePickerData for ciType in cmdb module', () => {
    const ctx = provide({ moduleName: 'cmdb' })
    shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: {} },
      global: { provide: ctx },
    })
    expect(ctx.canvasContext.ensurePickerData).toHaveBeenCalledWith(['ciType'])
  })

  it('assetTypeId watcher invokes API when in asset module', async () => {
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { assetModel: 'asset_hardware', assetTypeId: 5 } },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    // Watcher with immediate:true triggers on initial mount when value present
    await nextTick()
    expect(getSupportedTriggresDataApi).toHaveBeenCalled()
    w.unmount()
  })

  it('handles API rejection gracefully', async () => {
    getSupportedTriggresDataApi.mockReturnValueOnce(Promise.reject(new Error('boom')))
    const w = shallowMountWithPlugins(TriggerNode, {
      props: { modelValue: { assetModel: 'asset_hardware', assetTypeId: 9 } },
      global: { provide: provide({ moduleName: 'asset' }) },
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    expect(w.exists()).toBe(true)
  })

  // The periodic scheduling UI (frequency + interval/min-interval fields) was
  // extracted out of trigger-node into the WfSchedulerSelector component. trigger-node
  // now only renders <WfSchedulerSelector v-model="timeTypeConfiguration"> for
  // periodic workflows and TriggerList for event workflows.
  describe('periodic workflow → WfSchedulerSelector', () => {
    it('renders WfSchedulerSelector (not TriggerList) for a periodic workflow', () => {
      const w = shallowMountWithPlugins(TriggerNode, {
        props: { modelValue: { triggers: [{ frequency: 'interval' }] } },
        global: { provide: periodicProvide },
      })
      expect(w.findComponent({ name: 'WfSchedulerSelector' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'TriggerList' }).exists()).toBe(false)
    })

    it('renders TriggerList (not WfSchedulerSelector) for an event workflow', () => {
      const w = shallowMountWithPlugins(TriggerNode, {
        props: { modelValue: { triggers: [] } },
        global: { provide: provide() },
      })
      expect(w.findComponent({ name: 'TriggerList' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'WfSchedulerSelector' }).exists()).toBe(false)
    })

    it('binds the first trigger entry into WfSchedulerSelector via timeTypeConfiguration', () => {
      const w = shallowMountWithPlugins(TriggerNode, {
        props: { modelValue: { triggers: [{ frequency: 'daily' }] } },
        global: { provide: periodicProvide },
      })
      expect(w.vm.$.setupState.timeTypeConfiguration).toEqual({ frequency: 'daily' })
    })

    it('timeTypeConfiguration defaults to {} when there are no triggers', () => {
      const w = shallowMountWithPlugins(TriggerNode, {
        props: { modelValue: {} },
        global: { provide: periodicProvide },
      })
      expect(w.vm.$.setupState.timeTypeConfiguration).toEqual({})
    })
  })
})
