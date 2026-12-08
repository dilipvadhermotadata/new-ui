/**
 * Integration: CreateRecordNode + the real UpdateActionList.
 *
 * Covers TFS_43207 — a Create Task node used to open with only the API's mandatory
 * fields (Subject, Estimated Time), so publish failed with "Assignee is required for
 * Task Creation" until the user hunted down Associate Parent Entity by hand. Only
 * UpdateActionInput (the row editor) is stubbed; the seeding logic is real.
 */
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
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({ getAssetTypeSystemName: {} }))
vi.mock('../../update-action/update-action-input.vue', () => ({
  default: { name: 'UpdateActionInput', template: '<div class="stub-row" />' },
}))

import { mount } from '@vue/test-utils'
import CreateRecordNode from '../create-record-node.vue'

// Mirrors the real /supported-actions payload for the task module: Assignee comes
// back optional, only Subject and Estimated Time are flagged mandatory.
const TASK_ACTIONS = [
  { value: 'priorityId', propKey: 'create_entry', supportedGroupTypes: ['create_entry'] },
  {
    value: 'technicianId',
    propKey: 'create_entry',
    supportedGroupTypes: ['create_entry'],
    mandatory: false,
  },
  {
    value: 'estimatedTime',
    propKey: 'create_entry',
    supportedGroupTypes: ['create_entry'],
    inputType: 'estimatedTime',
    mandatory: true,
  },
  {
    value: 'subject',
    propKey: 'create_entry',
    supportedGroupTypes: ['create_entry'],
    mandatory: true,
  },
]

const provide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'task',
      attributes: { nodeActionCategory: { key: 'record' }, nodeActionPropKey: 'create_entry' },
    },
    actionNodeSupportedActions: { record: TASK_ACTIONS },
    ensurePickerData: vi.fn(),
    recordOptions: {},
  },
  workflowContext: { workflow: { moduleName: 'task', type: 'normal' }, subModuleName: '' },
})

const stubs = {
  FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'modelValue'] },
}

// The node re-emits whatever the list seeds; grab the newest payload.
const seededActions = (w) => {
  const emitted = w.emitted('update:modelValue') || []
  return (emitted[emitted.length - 1]?.[0]?.actions || []).map((a) => a.action)
}

const mountNode = (actions = []) =>
  mount(CreateRecordNode, {
    props: { modelValue: { actions } },
    global: { provide: provide(), stubs },
  })

describe('create task node — dependent mandatory fields (TFS_43207)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('seeds Associate Parent Entity and Assignee alongside the API mandatory fields', async () => {
    const w = mountNode()
    await nextTick()
    expect(seededActions(w)).toEqual(
      expect.arrayContaining(['estimatedTime', 'subject', 'associateParentEntity', 'technicianId'])
    )
  })

  it('seeds Assignee after Associate Parent Entity, not before it', async () => {
    const w = mountNode()
    await nextTick()
    const seeded = seededActions(w)
    expect(seeded.indexOf('technicianId')).toBeGreaterThan(seeded.indexOf('associateParentEntity'))
  })

  it('does not seed non-mandatory API fields', async () => {
    const w = mountNode()
    await nextTick()
    expect(seededActions(w)).not.toContain('priorityId')
  })

  it('seeds Associate Parent Entity as off so existing workflows keep their behaviour', async () => {
    const w = mountNode()
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    const assoc = emitted[emitted.length - 1][0].actions.find(
      (a) => a.action === 'associateParentEntity'
    )
    expect(assoc.value).toBe(false)
  })

  it('leaves Assignee out of the seed once the parent entity is associated', async () => {
    const w = mountNode([{ guid: 'g1', action: 'associateParentEntity', value: true }])
    await nextTick()
    const seeded = seededActions(w)
    expect(seeded).toContain('subject') // seeding ran, so the absence below is real
    expect(seeded).not.toContain('technicianId')
  })

  it('keeps an already-configured Assignee row untouched', async () => {
    const w = mountNode([
      { guid: 'g1', action: 'technicianId', value: 7 },
      { guid: 'g2', action: 'associateParentEntity', value: false },
    ])
    await nextTick()
    const seeded = seededActions(w)
    expect(seeded.filter((a) => a === 'technicianId')).toHaveLength(1)
  })
})
