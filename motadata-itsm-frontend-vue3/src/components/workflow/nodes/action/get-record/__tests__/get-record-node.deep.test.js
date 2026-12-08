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

// The error-path tests would otherwise render a real Ant notification, which crashes in jsdom.
const errorNotification = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import GetRecordNode from '../get-record-node.vue'
import { getSupportedQualificationDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = (moduleName = 'request', selectedNodeOverride = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'getRecord' },
        nodeActionPropKey: moduleName === 'request' ? 'get_request' : 'get_service_request',
      },
      ...selectedNodeOverride,
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    supportValueReferenceData: {
      models: {
        getRecord: {
          fields: [
            { dbKey: 'id', columnName: 'ID', sortable: true },
            { dbKey: 'name', columnName: 'Name', sortable: false },
          ],
        },
      },
    },
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName }, subModuleName: '' },
})

describe('get-record-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- assetTypeId computed ---

  it('assetTypeId getter reads modelValue.assetTypeId', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 42 } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.assetTypeId).toBe(42)
  })

  it('assetTypeId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.assetTypeId = 99
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ assetTypeId: 99 })
  })

  // --- serviceCatalogId computed ---

  it('serviceCatalogId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], serviceCatalogId: 7 } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.serviceCatalogId).toBe(7)
  })

  it('serviceCatalogId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.serviceCatalogId = 13
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ serviceCatalogId: 13 })
  })

  // --- ciTypeId computed ---

  it('ciTypeId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 3 } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.ciTypeId).toBe(3)
  })

  it('ciTypeId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.ciTypeId = 8
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ ciTypeId: 8 })
  })

  // --- formData computed ---

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{ filter: 'x' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({ filter: 'x' })
  })

  it('formData getter returns {} when no actions', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with GetRecordAction', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { filter: 'y' }
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('GetRecordAction')
    expect(payload.actions[0].actionType).toBe('get_record')
    expect(payload.actions[0].action).toBe('get_request')
  })

  // --- isAssetModule ---

  it('isAssetModule=true for asset_hardware', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset_hardware') },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  it('isAssetModule=true for asset_software', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset_software') },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  it('isAssetModule=false for request', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(false)
  })

  // --- isServiceRequestModule ---

  it('isServiceRequestModule=true when nodeActionPropKey=get_service_request', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('request', {
          attributes: {
            nodeActionCategory: { key: 'getRecord' },
            nodeActionPropKey: 'get_service_request',
          },
        }),
      },
    })
    expect(w.vm.$.setupState.isServiceRequestModule).toBe(true)
  })

  it('isServiceRequestModule=false for other keys', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.isServiceRequestModule).toBe(false)
  })

  // --- isCmdbModule ---

  it('isCmdbModule=true for cmdb', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('cmdb') },
    })
    expect(w.vm.$.setupState.isCmdbModule).toBe(true)
  })

  it('isCmdbModule=false for request', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.isCmdbModule).toBe(false)
  })

  // --- qualificationOptions ---

  it('qualificationOptions returns moduleQualificationOptions for regular module', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.qualificationOptions).toBeDefined()
  })

  it('qualificationOptions returns assetQualificationOptions when isAsset and assetTypeId set', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 5 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await new Promise((r) => setTimeout(r, 0))
    // assetQualificationOptions populated
    expect(Array.isArray(w.vm.$.setupState.qualificationOptions)).toBe(true)
  })

  it('qualificationOptions returns ciQualificationOptions when isCmdb and ciTypeId set', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 3 } },
      global: { provide: buildProvide('cmdb') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(Array.isArray(w.vm.$.setupState.qualificationOptions)).toBe(true)
  })

  // --- sortOptions ---

  it('sortOptions returns sorted fields', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    const opts = w.vm.$.setupState.sortOptions
    expect(opts).toHaveLength(1)
    expect(opts[0]).toEqual({ value: 'id', label: 'ID' })
  })

  // --- watchers ---

  it('moduleName watcher calls getSupportedQualificationDataApi for non-asset non-cmdb', async () => {
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('request')
  })

  it('moduleName watcher maps service_catalog to request', async () => {
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('request')
  })

  it('assetTypeId watcher calls API when isAssetModule and newVal set', async () => {
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 10 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('getRecord', null, {
      assetCiTypeId: 10,
    })
  })

  it('assetTypeId watcher emits update when oldValue differs', async () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{ filter: 'f' }], assetTypeId: 5 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await w.setProps({ modelValue: { actions: [{ filter: 'f' }], assetTypeId: 10 } })
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('ciTypeId watcher calls API when isCmdb and newVal set', async () => {
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 3 } },
      global: { provide: buildProvide('cmdb') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('cmdb', null, {
      assetCiTypeId: 3,
    })
  })

  it('serviceCatalogId watcher calls API when isServiceRequest and newVal set', async () => {
    const provide = buildProvide('request', {
      attributes: {
        nodeActionCategory: { key: 'getRecord' },
        nodeActionPropKey: 'get_service_request',
      },
    })
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], serviceCatalogId: 4 } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('service_catalog', 4)
  })

  // --- outputChange function ---

  it('outputChange emits output-change on mount', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ model: 'request', type: 'record' })
  })

  it('outputChange includes assetTypeId when set', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 11 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    const payload = emitted[0][0]
    expect(payload.assetTypeId).toBe(11)
  })

  // --- handleDescriptionChange ---

  it('handleDescriptionChange emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    w.vm.$.setupState.handleDescriptionChange('desc text')
    expect(w.emitted('description-change')[0]).toEqual(['desc text'])
  })

  // --- onMounted ---

  it('onMounted calls ensurePickerData for asset module', () => {
    const provide = buildProvide('asset_hardware')
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['assetType'])
  })

  it('onMounted calls ensurePickerData for cmdb module', () => {
    const provide = buildProvide('cmdb')
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['ciType'])
  })

  it('onMounted calls fetchReferenceData with modelKey', () => {
    const provide = buildProvide('request')
    shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(provide.canvasContext.fetchReferenceData).toHaveBeenCalledWith('getRecord')
  })

  // --- API error handling ---

  it('assetTypeId watcher handles API error gracefully', async () => {
    getSupportedQualificationDataApi.mockRejectedValue(new Error('fail'))
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], assetTypeId: 1 } },
      global: { provide: buildProvide('asset_hardware') },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(w.vm.$.setupState.assetQualificationOptions).toEqual([])
    getSupportedQualificationDataApi.mockResolvedValue([{ id: 1 }])
  })

  it('ciTypeId watcher handles API error gracefully', async () => {
    getSupportedQualificationDataApi.mockRejectedValue(new Error('fail'))
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], ciTypeId: 1 } },
      global: { provide: buildProvide('cmdb') },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(w.vm.$.setupState.ciQualificationOptions).toEqual([])
    getSupportedQualificationDataApi.mockResolvedValue([{ id: 1 }])
  })

  it('serviceCatalogId watcher handles API error gracefully', async () => {
    getSupportedQualificationDataApi.mockRejectedValue(new Error('fail'))
    const provide = buildProvide('request', {
      attributes: {
        nodeActionCategory: { key: 'getRecord' },
        nodeActionPropKey: 'get_service_request',
      },
    })
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}], serviceCatalogId: 1 } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(w.vm.$.setupState.serviceRequestQualificationOptions).toEqual([])
    expect(errorNotification).toHaveBeenCalled()
    getSupportedQualificationDataApi.mockResolvedValue([{ id: 1 }])
  })
})
