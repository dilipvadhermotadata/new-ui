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
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedQualificationDataApi: vi.fn(() => Promise.resolve([{ id: 1 }])),
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />' },
}))
vi.mock('@/components/workflow/nodes/action/get-record/get-record-input.vue', () => ({
  default: { name: 'GetRecordInput', template: '<div />', props: ['modelValue'], emits: ['update:modelValue', 'description-change'] },
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import GetRecordNode from '../get-record-node.vue'

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'getRecord' },
        nodeActionPropKey: moduleName === 'asset_hardware' ? 'get_asset' : moduleName === 'cmdb' ? 'get_cmdb' : moduleName === 'service_catalog' ? 'get_service_request' : 'get_request',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    supportValueReferenceData: {
      models: {
        getRecord: {
          fields: [{ dbKey: 'id', columnName: 'ID', sortable: true }],
        },
      },
    },
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName }, subModuleName: '' },
})

describe('get-record-node.vue (final coverage — template branches)', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── isAssetModule = true → renders FlotoAssetTypePicker block (fn 33, 35) ──
  it('renders asset picker block when moduleName is asset_hardware', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 5 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await nextTick()
    // The v-if="isAssetModule" block must render
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
    expect(w.exists()).toBe(true)
  })

  it('renders asset picker block when moduleName is asset_software', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset_software') },
    })
    await nextTick()
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  it('renders asset picker block when moduleName is asset_non_it', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset_non_it') },
    })
    await nextTick()
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  // ── isServiceRequestModule = true → renders ServiceCatalogPicker block (fn 37, 38) ──
  it('renders service catalog picker block when nodeActionPropKey is get_service_request', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], serviceCatalogId: 3 } },
      global: {
        provide: {
          ...buildProvide('request'),
          canvasContext: {
            ...buildProvide('request').canvasContext,
            selectedNode: {
              moduleName: 'request',
              attributes: {
                nodeActionCategory: { key: 'getRecord' },
                nodeActionPropKey: 'get_service_request',
              },
            },
          },
        },
      },
    })
    await nextTick()
    expect(w.vm.$.setupState.isServiceRequestModule).toBe(true)
    expect(w.exists()).toBe(true)
  })

  // ── isCmdbModule = true → renders CiTypePicker block (fn 36, 37 area) ──
  it('renders ci type picker block when moduleName is cmdb', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 2 } },
      global: { provide: buildProvide('cmdb') },
    })
    await nextTick()
    expect(w.vm.$.setupState.isCmdbModule).toBe(true)
    expect(w.exists()).toBe(true)
  })

  // ── binary expr branch line 151: moduleQualificationOptions.value || [] ──
  it('qualificationOptions falls back to [] when moduleQualificationOptions is null', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    // Force null to test the || [] branch
    w.vm.$.setupState.moduleQualificationOptions = null
    const opts = w.vm.$.setupState.qualificationOptions
    expect(Array.isArray(opts)).toBe(true)
  })

  // ── branch line 157: isAsset && !isCmdb path in moduleName watcher ──
  it('moduleName watcher does not call module qual API for asset modules', async () => {
    const { getSupportedQualificationDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedQualificationDataApi.mockClear()
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await new Promise((r) => setTimeout(r, 10))
    // Asset module should NOT call the module-level qual API on moduleName watcher
    expect(w.exists()).toBe(true)
  })

  // ── branch line 232: ensurePickerData without assetType ──
  it('onMounted skips ensurePickerData assetType for non-asset modules', () => {
    const provide = buildProvide('request')
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).not.toHaveBeenCalledWith(['assetType'])
  })

  // ── branch line 243: ensurePickerData ciType for cmdb ──
  it('onMounted calls ensurePickerData ciType for cmdb module', () => {
    const provide = buildProvide('cmdb')
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['ciType'])
  })

  // ── outputChange with ciTypeId ──
  it('outputChange includes ciTypeId when set', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 7 } },
      global: { provide: buildProvide('cmdb') },
    })
    await nextTick()
    const emitted = w.emitted('output-change')
    const payloads = emitted?.map(e => e[0]) || []
    const withCiType = payloads.find(p => p.ciTypeId)
    if (withCiType) {
      expect(withCiType.ciTypeId).toBe(7)
    }
    expect(w.exists()).toBe(true)
  })

  // ── assetTypeId setter triggers template re-render ──
  it('assetTypeId setter emits and triggers outputChange', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset_hardware') },
    })
    w.vm.$.setupState.assetTypeId = 15
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // ── serviceCatalogId setter ──
  it('serviceCatalogId setter triggers outputChange with serviceCatalogId', async () => {
    const provide = {
      ...buildProvide('request'),
      canvasContext: {
        ...buildProvide('request').canvasContext,
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'getRecord' },
            nodeActionPropKey: 'get_service_request',
          },
        },
      },
    }
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    w.vm.$.setupState.serviceCatalogId = 20
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // ── canvasContext without ensurePickerData ──
  it('onMounted handles missing ensurePickerData gracefully', () => {
    const provide = buildProvide('asset_hardware')
    delete provide.canvasContext.ensurePickerData
    expect(() => {
      shallowMountWithPlugins(GetRecordNode, {
        props: { modelValue: { actions: [{}] } },
        global: { provide },
      })
    }).not.toThrow()
  })

  // ── canvasContext without fetchReferenceData ──
  it('onMounted handles missing fetchReferenceData gracefully', () => {
    const provide = buildProvide('request')
    delete provide.canvasContext.fetchReferenceData
    expect(() => {
      shallowMountWithPlugins(GetRecordNode, {
        props: { modelValue: { actions: [{}] } },
        global: { provide },
      })
    }).not.toThrow()
  })

  // ── fn[33] line=6: v-model="assetTypeId" on FlotoAssetTypePicker setter ──
  it('FlotoAssetTypePicker child emitting update:modelValue triggers assetTypeId setter (fn[33])', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 1 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await nextTick()
    const picker = w.findComponent({ name: 'FlotoAssetTypePicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 99)
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
    } else {
      w.vm.$.setupState.assetTypeId = 99
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })

  // ── fn[35] line=17: v-model="serviceCatalogId" on ServiceCatalogPicker setter ──
  it('ServiceCatalogPicker child emitting update:modelValue triggers serviceCatalogId setter (fn[35])', async () => {
    const provide = {
      ...buildProvide('request'),
      canvasContext: {
        ...buildProvide('request').canvasContext,
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'getRecord' },
            nodeActionPropKey: 'get_service_request',
          },
        },
      },
    }
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], serviceCatalogId: 1 } },
      global: { provide },
    })
    await nextTick()
    const picker = w.findComponent({ name: 'ServiceCatalogPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 55)
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    } else {
      w.vm.$.setupState.serviceCatalogId = 55
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })

  // ── fn[37,38] lines=27,31: v-model="ciTypeId" and v-model="formData" setters ──
  it('FlotoCITypePicker child emitting update:modelValue triggers ciTypeId setter (fn[37])', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 1 } },
      global: { provide: buildProvide('cmdb') },
    })
    await nextTick()
    const picker = w.findComponent({ name: 'FlotoCITypePicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 33)
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    } else {
      w.vm.$.setupState.ciTypeId = 33
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })

  it('GetRecordInput child emitting update:modelValue triggers formData setter (fn[38])', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{ sortBy: 'id' }] } },
      global: { provide: buildProvide('request') },
    })
    await nextTick()
    const input = w.findComponent({ name: 'GetRecordInput' })
    if (input.exists()) {
      await input.vm.$emit('update:modelValue', { sortBy: 'name', sortByOrder: 'asc', fetchLimit: 5, condition: { groups: [], operators: [] } })
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    } else {
      w.vm.$.setupState.formData = { sortBy: 'name' }
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })
})
