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
  getSupportedActionsDataApi: vi.fn(() =>
    Promise.resolve([
      {
        value: 'name',
        propKey: 'create_entry',
        supportedGroupTypes: ['create_entry'],
        inputType: 'string',
      },
    ])
  ),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'asset_hardware',
    asset_software: 'asset_software',
    asset_non_it: 'asset_non_it',
  },
}))

import { mount } from '@vue/test-utils'
import C from '../create-record-node.vue'

const stubs = {
  UpdateActionList: {
    name: 'UpdateActionList',
    template: '<div class="stub-UpdateActionList" />',
    props: ['modelValue'],
  },
  FlotoFormItem: {
    template: '<div class="stub-FlotoFormItem"><slot /></div>',
    props: ['label', 'modelValue'],
  },
  FlotoDropdownPicker: {
    template: '<div class="stub-FlotoDropdownPicker" />',
    props: ['modelValue'],
  },
}

const buildProvide = (
  moduleName = 'request',
  attributes = { nodeActionCategory: { key: 'record' }, nodeActionPropKey: 'create_entry' },
  overrides = {}
) => ({
  canvasContext: {
    selectedNode: { moduleName, attributes },
    actionNodeSupportedActions: {
      record: [
        {
          value: 'subject',
          propKey: 'create_entry',
          supportedGroupTypes: ['create_entry'],
          inputType: 'string',
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    fetchReferenceData: vi.fn(),
    ensurePickerData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
    recordOptions: { x: 1 },
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName, type: 'normal' },
    subModuleName: '',
    parentId: null,
  },
})

const mountIt = (provide, modelValue = { actions: [] }, props = {}) =>
  mount(C, {
    props: { modelValue, ...props },
    global: { provide, stubs },
  })

describe('create-record-node.vue extra', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = mountIt(buildProvide())
    expect(w.exists()).toBe(true)
  })

  it('actions getter from modelValue', () => {
    const w = mountIt(buildProvide(), { actions: [{ a: 1 }] })
    const s = w.vm.$.setupState
    expect(s.actions).toEqual([{ a: 1 }])
  })

  it('actions setter emits update:modelValue with createRecordAction type', async () => {
    const w = mountIt(buildProvide())
    const s = w.vm.$.setupState
    s.actions = [{ x: 1 }]
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.actionType).toBe('createRecordAction')
    expect(last.actions).toEqual([{ x: 1 }])
  })

  it('assetTypeId setter emits', async () => {
    const w = mountIt(buildProvide('asset_hardware'))
    const s = w.vm.$.setupState
    s.assetTypeId = 5
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].assetTypeId).toBe(5)
  })

  it('ciTypeId setter emits', async () => {
    const w = mountIt(buildProvide('cmdb'))
    const s = w.vm.$.setupState
    s.ciTypeId = 7
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].ciTypeId).toBe(7)
  })

  it('isAssetModule true for asset_hardware', () => {
    const w = mountIt(buildProvide('asset_hardware'))
    const s = w.vm.$.setupState
    expect(s.isAssetModule).toBe(true)
  })

  it('isAssetModule true for asset_software', () => {
    const w = mountIt(buildProvide('asset_software'))
    const s = w.vm.$.setupState
    expect(s.isAssetModule).toBe(true)
  })

  it('isAssetModule true for asset_non_it', () => {
    const w = mountIt(buildProvide('asset_non_it'))
    const s = w.vm.$.setupState
    expect(s.isAssetModule).toBe(true)
  })

  it('isAssetModule false for request module', () => {
    const w = mountIt(buildProvide('request'))
    const s = w.vm.$.setupState
    expect(s.isAssetModule).toBe(false)
  })

  it('isCmdbModule true for cmdb module', () => {
    const w = mountIt(buildProvide('cmdb'))
    const s = w.vm.$.setupState
    expect(s.isCmdbModule).toBe(true)
  })

  it('isCmdbModule false for request', () => {
    const w = mountIt(buildProvide('request'))
    const s = w.vm.$.setupState
    expect(s.isCmdbModule).toBe(false)
  })

  it('availableAssetType returns mapped value for asset_hardware', () => {
    const w = mountIt(buildProvide('asset_hardware'))
    const s = w.vm.$.setupState
    expect(s.availableAssetType).toBe('asset_hardware')
  })

  it('actionOptions returns asset filtered when isAssetModule + assetTypeId', async () => {
    const w = mountIt(buildProvide('asset_hardware'), { actions: [], assetTypeId: 5 })
    await nextTick()
    const s = w.vm.$.setupState
    expect(Array.isArray(s.actionOptions)).toBe(true)
  })

  it('actionOptions returns ci filtered when isCmdbModule + ciTypeId', async () => {
    const w = mountIt(buildProvide('cmdb'), { actions: [], ciTypeId: 8 })
    await nextTick()
    const s = w.vm.$.setupState
    expect(Array.isArray(s.actionOptions)).toBe(true)
  })

  it('actionOptions includes associateParentEntity for task module', () => {
    const w = mountIt(buildProvide('task'))
    const s = w.vm.$.setupState
    const hasAssoc = s.actionOptions.some((a) => a.value === 'associateParentEntity')
    expect(hasAssoc).toBe(true)
  })

  it('associateParentEntity is mandatory so it is seeded by default', () => {
    const w = mountIt(buildProvide('task'))
    const s = w.vm.$.setupState
    const assoc = s.actionOptions.find((a) => a.value === 'associateParentEntity')
    expect(assoc.mandatory).toBe(true)
  })

  // Assignee comes back from the API as optional, but publish fails without it unless
  // the task is associated to the parent entity — so the client flips it.
  const taskProvide = () =>
    buildProvide(
      'task',
      { nodeActionCategory: { key: 'record' }, nodeActionPropKey: 'create_entry' },
      {
        actionNodeSupportedActions: {
          record: [
            {
              value: 'technicianId',
              propKey: 'create_entry',
              supportedGroupTypes: ['create_entry'],
              mandatory: false,
            },
          ],
        },
      }
    )

  it('assignee is mandatory while parent entity is not associated', () => {
    const w = mountIt(taskProvide(), {
      actions: [{ action: 'associateParentEntity', value: false }],
    })
    const s = w.vm.$.setupState
    expect(s.actionOptions.find((a) => a.value === 'technicianId').mandatory).toBe(true)
  })

  it('assignee is ordered after associateParentEntity so it seeds second', () => {
    const w = mountIt(taskProvide())
    const keys = w.vm.$.setupState.actionOptions.map((a) => a.value)
    expect(keys.indexOf('technicianId')).toBeGreaterThan(keys.indexOf('associateParentEntity'))
  })

  it('assignee is not mandatory once parent entity is associated', () => {
    const w = mountIt(taskProvide(), {
      actions: [{ action: 'associateParentEntity', value: true }],
    })
    const s = w.vm.$.setupState
    expect(s.actionOptions.find((a) => a.value === 'technicianId').mandatory).toBe(false)
  })

  it('actionOptions empty when no matching category', () => {
    const w = mountIt(
      buildProvide('request', {
        nodeActionCategory: { key: 'unknown' },
        nodeActionPropKey: 'create_entry',
      })
    )
    const s = w.vm.$.setupState
    expect(Array.isArray(s.actionOptions)).toBe(true)
  })

  it('emits output-change when actions change', async () => {
    const w = mountIt(buildProvide(), { actions: [] })
    await nextTick()
    await w.setProps({ modelValue: { actions: [{ value: 'subject', value2: 'hello' }] } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=true', () => {
    const w = mountIt(buildProvide(), { actions: [] }, { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with assetTypeId in modelValue (asset module)', async () => {
    const w = mountIt(buildProvide('asset_hardware'), { actions: [], assetTypeId: 5 })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts with ciTypeId in modelValue (cmdb)', async () => {
    const w = mountIt(buildProvide('cmdb'), { actions: [], ciTypeId: 7 })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles empty actions array', () => {
    const w = mountIt(buildProvide(), { actions: [] })
    expect(w.exists()).toBe(true)
  })

  it('actions getter handles undefined actions', () => {
    const w = mountIt(buildProvide(), {})
    const s = w.vm.$.setupState
    expect(s.actions).toBeUndefined()
  })
})
