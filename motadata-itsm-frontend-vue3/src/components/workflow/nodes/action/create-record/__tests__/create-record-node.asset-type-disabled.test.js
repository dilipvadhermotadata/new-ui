/**
 * Integration: CreateRecordNode + the real UpdateActionList.
 *
 * On asset / CMDB create entry the type comes from the picker above the attribute list, so the
 * API's mandatory assetTypeId / ciTypeId attribute must be disabled and never auto-seeded — both
 * before a type is picked (generic option list) and after (per-type list from the API).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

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
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({ getAssetTypeSystemName: {} }))
vi.mock('../../update-action/update-action-input.vue', () => ({
  default: { name: 'UpdateActionInput', template: '<div class="stub-row" />' },
}))

import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import CreateRecordNode from '../create-record-node.vue'
import UpdateActionList from '../../update-action/update-action-list.vue'

const createEntry = { propKey: 'create_entry', supportedGroupTypes: ['create_entry'] }
const actionsWith = (...typeFields) => [
  { value: 'name', mandatory: true, ...createEntry },
  ...typeFields.map((value) => ({ value, mandatory: true, ...createEntry })),
  { value: 'serialNumber', ...createEntry },
]

const mountNode = ({ moduleName, actions, modelValue = { actions: [] } }) =>
  mount(CreateRecordNode, {
    props: { modelValue },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            moduleName,
            attributes: {
              nodeActionCategory: { key: 'record' },
              nodeActionPropKey: 'create_entry',
            },
          },
          actionNodeSupportedActions: { record: actions },
          ensurePickerData: vi.fn(),
          recordOptions: {},
        },
        workflowContext: { workflow: { moduleName, type: 'normal' }, subModuleName: '' },
      },
      stubs: { FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'modelValue'] } },
    },
  })

// The node re-emits whatever the list seeds; grab the newest payload.
const seededActions = (w) =>
  (w.emitted('update:modelValue')?.at(-1)?.[0]?.actions || []).map((a) => a.action)

const listOption = (w, value) =>
  w
    .findComponent(UpdateActionList)
    .props('actionOptions')
    .find((o) => o.value === value)

describe.each([
  {
    label: 'Asset Type',
    moduleName: 'asset_hardware',
    typeField: 'assetTypeId',
    apiModel: 'record',
  },
  { label: 'CI Type', moduleName: 'cmdb', typeField: 'ciTypeId', apiModel: 'cmdb' },
])('create record node — $label attribute', ({ moduleName, typeField, apiModel }) => {
  const actions = actionsWith(typeField)

  beforeEach(() => vi.clearAllMocks())

  it('does not seed it before a type is picked', async () => {
    const w = mountNode({ moduleName, actions })
    await nextTick()
    expect(seededActions(w)).toEqual(['name'])
    expect(listOption(w, typeField).disabled).toBe(true)
  })

  it('disables and skips it in the per-type list once a type is picked', async () => {
    getSupportedActionsDataApi.mockResolvedValueOnce(actions)
    const w = mountNode({ moduleName, actions: [], modelValue: { actions: [], [typeField]: 5 } })
    await flushPromises()
    expect(getSupportedActionsDataApi).toHaveBeenCalledWith(apiModel, null, 5)
    expect(seededActions(w)).toEqual(['name'])
    expect(listOption(w, typeField).disabled).toBe(true)
  })

  it('leaves other attributes enabled', async () => {
    const w = mountNode({ moduleName, actions })
    await nextTick()
    expect(listOption(w, 'serialNumber').disabled).toBeFalsy()
  })
})

describe('create record node — other modules', () => {
  it('does not touch assetTypeId or ciTypeId', async () => {
    const w = mountNode({ moduleName: 'request', actions: actionsWith('assetTypeId', 'ciTypeId') })
    await nextTick()
    expect(seededActions(w)).toEqual(['name', 'assetTypeId', 'ciTypeId'])
    expect(listOption(w, 'assetTypeId').disabled).toBeFalsy()
    expect(listOption(w, 'ciTypeId').disabled).toBeFalsy()
  })
})
