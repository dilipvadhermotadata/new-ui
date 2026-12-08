/**
 * Test type: Round-trip stability (the transform layer's core contract)
 *
 * A node's operative settings must survive save → reload unchanged. The audit's
 * dominant bug class is a field written by a drawer but missing from one side
 * of the per-actionType transform, silently dropped on save. This harness pins
 * the detectable half of that contract: for every actionType the map knows,
 *   toServer(fromServer(toServer(action)))  must equal  toServer(action)
 * — if the pair drops or invents a field, the second pass differs.
 */
import { describe, it, expect } from 'vitest'
import { transformAction, transformActionForServer } from '../advanced-action'

// Minimal-but-plausible client action per type. Only fields the transforms read
// unconditionally; the point is pair stability, not exhaustive field coverage.
const BASE = {
  action: 'subject',
  description: 'a description',
  isCustomField: false,
}

const CLIENT_ACTIONS = {
  setValue: {
    ...BASE,
    actionType: 'setValue',
    valueOriginType: 'direct',
    setFieldActionType: 'to',
    valueType: 'string',
    value: 'High',
  },
  email: {
    ...BASE,
    actionType: 'email',
    subject: 'Hello',
    content: '<p>Body</p>',
    emails: ['a@b.c'],
    ccEmails: [],
    technicianGroups: [],
    groupSetActionType: 'to',
    emailSetActionType: 'to',
    ccEmailSetActionType: 'to',
    emailValueOriginType: 'direct',
    ccEmailValueOriginType: 'direct',
  },
  sms: { ...BASE, actionType: 'sms', content: 'hi', technicianGroups: [], contactNumber: [] },
  task: {
    ...BASE,
    actionType: 'task',
    subject: 'Do it',
    technicianId: 1,
    taskTypeId: 2,
    statusId: 3,
    priorityId: 4,
    groupId: 5,
    taskDescription: 'd',
    associateParentEntity: true,
    dueBy: 1700007200000,
    estimatedTime: 45,
    estimatedTimeUnit: 'minutes',
    notifyBeforeHours: 1,
    notifyBeforeHoursTimeUnit: 'hours',
    fieldValueDetails: {},
  },
  addtask: {
    ...BASE,
    actionType: 'addtask',
    subject: 'Do it',
    taskTypeId: 7,
    startTime: 1700000000000,
    endTime: 1700003600000,
    statusId: 3,
    priorityId: 4,
    estimatedTime: 30,
    estimatedTimeUnit: 'minutes',
    notifyBeforeHours: 2,
    notifyBeforeHoursTimeUnit: 'hours',
    taskDependencyStage: 'none',
    taskDescription: 'desc',
    fileAttachements: [],
    technicianSetActionType: 'to',
    groupSetActionType: 'to',
    technicians: [11],
    technicianGroups: [22],
    technicianId: 11,
    groupId: 22,
    fieldValueDetails: {},
  },
  watcher: {
    ...BASE,
    actionType: 'watcher',
    technicianSetActionType: 'to',
    groupSetActionType: 'to',
    technicians: [11],
    technicianGroups: [22],
  },
  plugin: {
    ...BASE,
    actionType: 'plugin',
    pluginIdentifier: 'my-plugin',
    // guid-bearing rows: a reload must KEEP stored guids, not mint new ones
    inputMapping: [{ guid: 'g-in-1', key: 'k', value: 'v' }],
    outputMapping: [{ guid: 'g-out-1', key: 'o', value: 'w' }],
  },
  api: {
    ...BASE,
    actionType: 'api',
    url: 'https://x.example',
    headers: [{ guid: 'g-h-1', key: 'Auth', value: 'token' }],
    outputMapping: [{ guid: 'g-om-1', key: 'status', value: 'statusName' }],
  },
  smart_field: { ...BASE, actionType: 'smart_field', fields: [{ id: 1, name: 'f' }] },
  announcement: { ...BASE, actionType: 'announcement' },
  deploye_package: { ...BASE, actionType: 'deploye_package' },
  create_ticket: { ...BASE, actionType: 'create_ticket', serviceCatalogId: 9 },
  cross_module: {
    ...BASE,
    actionType: 'cross_module',
    moduleName: 'request',
    crossModuleActionType: 'create',
    actions: [],
  },
  note: { ...BASE, actionType: 'note', noteName: 'n', noteDescription: 'nd' },
  module_relation: { ...BASE, actionType: 'module_relation', moduleName: 'request' },
  integration_plugin: {
    ...BASE,
    actionType: 'integration_plugin',
    appId: 3,
    appInstanceId: 4,
    inputMapping: [{ guid: 'g-ip-1', key: 'a', value: 'b' }],
    outputMapping: [{ guid: 'g-ip-2', key: 'c', value: 'd' }],
  },
  user: { ...BASE, actionType: 'user' },
  warranty: { ...BASE, actionType: 'warranty', value: 'ws-1' },
  get_record: {
    ...BASE,
    actionType: 'get_record',
    moduleName: 'request',
    model: 'request',
    sortBy: 'createdTime',
    sortByOrder: 'desc',
  },
  get_records: {
    ...BASE,
    actionType: 'get_records',
    moduleName: 'request',
    model: 'request',
    fetchLimit: 25,
    sortBy: 'createdTime',
    sortByOrder: 'desc',
  },
  manual_approval: { ...BASE, actionType: 'manual_approval', subject: 'Approve?' },
  request_signature: { ...BASE, actionType: 'request_signature', templateConfigId: 12 },
  reply_to_requester: {
    ...BASE,
    actionType: 'reply_to_requester',
    content: 'reply',
    fileAttachments: [],
  },
  conversation: {
    ...BASE,
    actionType: 'conversation',
    subject: 's',
    emailContent: 'c',
    conversationType: 'public_note',
    conversationFileAttachments: [],
    conversationConsiderAsFirstResponse: true,
    conversationCopyFromParent: false,
  },
  ticket_work: {
    ...BASE,
    actionType: 'ticket_work',
    conversationType: 'work',
    conversationFileAttachments: [],
    conversationCopyFromParent: false,
  },
  custom_field: { ...BASE, actionType: 'custom_field' },
  approval: { ...BASE, actionType: 'approval' },
  approval_reminder: { ...BASE, actionType: 'approval_reminder' },
  priority_matrix: { ...BASE, actionType: 'priority_matrix' },
  relation: { ...BASE, actionType: 'relation' },
  sync_rule: { ...BASE, actionType: 'sync_rule' },
  generate_barcode: { ...BASE, actionType: 'generate_barcode' },
  update_eosl_data: { ...BASE, actionType: 'update_eosl_data' },
  approval_ask: { ...BASE, actionType: 'approval_ask' },
  teams: { ...BASE, actionType: 'teams' },
  whatsapp: { ...BASE, actionType: 'whatsapp' },
  google_chat: { ...BASE, actionType: 'google_chat' },
  app: { ...BASE, actionType: 'app', appActionType: 'teams', appAction: 'send_message' },
}

describe('action transform round-trip stability', () => {
  for (const actionType of Object.keys(CLIENT_ACTIONS)) {
    it(`${actionType} survives save → reload → save`, () => {
      const client = CLIENT_ACTIONS[actionType]

      const firstSave = transformActionForServer(client)
      const reloaded = transformAction(firstSave)
      const secondSave = transformActionForServer(reloaded)

      expect(secondSave).toEqual(firstSave)
    })
  }
})

/**
 * Round-trip stability cannot catch a field that BOTH sides drop consistently --
 * it stays stable while the value is thrown away. These pin fields that
 * transformAction reads back and the backend declares, so they must survive the
 * very first save even when no drawer currently writes them.
 */
describe('fields the server declares actually reach the payload', () => {
  it('plugin sends outputMapping, not just inputMapping', () => {
    const saved = transformActionForServer(CLIENT_ACTIONS.plugin)
    expect(saved.inputMapping).toBeDefined()
    expect(saved.outputMapping).toBeDefined()
  })

  it('integration_plugin sends both mappings', () => {
    const saved = transformActionForServer(CLIENT_ACTIONS.integration_plugin)
    expect(saved.inputMapping).toBeDefined()
    expect(saved.outputMapping).toBeDefined()
  })
})
