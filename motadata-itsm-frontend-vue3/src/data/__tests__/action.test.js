import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/value-type', () => ({
  transformValueType: vi.fn((v) => ({ valueType: 'string', value: 'mock-val' })),
  transformValueTypeForServer: vi.fn((type, val) => ({ value: { type, val } })),
}))
vi.mock('@data/form', () => ({
  transformField: vi.fn((f) => ({ ...f, transformed: true })),
  buildInputTypeForField: vi.fn(() => 'text'),
  getAdditionalFieldProps: vi.fn(() => ({})),
  transformApiField: vi.fn((a) => ({ apiTransformed: true })),
  transformApiFieldForServer: vi.fn((a) => ({ apiServerTransformed: true })),
}))
vi.mock('@data/announcement', () => ({
  transformAnnouncement: vi.fn((a) => ({ announcementTransformed: true })),
  transformAnnouncementForServer: vi.fn((a) => ({ announcementServerTransformed: true })),
}))
vi.mock('@data/remote-deployment', () => ({
  transformRemoteDeploymentForDetail: vi.fn((a) => ({ deploymentTransformed: true })),
  transformRemoteDeploymentForServer: vi.fn((a) => ({ deploymentServerTransformed: true })),
}))
vi.mock('@data/qualification', () => ({
  dropdownTypeMap: {},
  transformQualificationForServer: vi.fn((q) => ({ serverQual: true })),
  transformQualification: vi.fn((q) => ({ clientQual: true })),
}))
vi.mock('@data/print-template', () => ({
  transformConfigurableKeywords: vi.fn((key, val) => ({ key, val })),
  transformConfigurableKeywordsForServer: vi.fn((kw) => ({ serverKeywords: true })),
}))

import {
  transformAvailableAction,
  transformAction,
  transformActionForServer,
  transformIntegrationPluginMapping,
  transformIntegrationPluginMappingForServer,
  transformTeamsAppAction,
  transformTeamsAppActionForServer,
  transformWhatsAppAction,
} from '@data/action'

describe('action.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformAvailableAction', () => {
    it('transforms email action type', () => {
      const result = transformAvailableAction({
        type: 'EmailActionRest',
        fieldName: 'email_field',
        displayName: 'Email',
        customField: false,
        inputTypes: 'email',
        primitiveType: 'string',
      })
      expect(result.type).toBe('email')
      expect(result.label).toBe('Email')
      expect(result.value).toBe('email_field')
    })

    it('throws for unsupported type', () => {
      expect(() => transformAvailableAction({ type: 'UnsupportedRest' })).toThrow(
        'is not supported'
      )
    })

    // Currency is a number with a currency picker attached — it collapses onto the number
    // field everywhere else, so `allowDecimal` has to decide its type the same way.
    it.each([
      ['number', true, 'double'],
      ['number', false, 'integer'],
      ['currency', true, 'double'],
      ['currency', false, 'integer'],
    ])('maps a %s field with allowDecimal=%s to %s', (type, allowDecimal, expected) => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Set Value',
        inputTypes: 'text',
        primitiveType: 'string',
        field: { type, attributes: { allowDecimal } },
      })
      expect(result.valueType).toBe(expected)
    })

    it('transforms action with field', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Set Value',
        customField: true,
        inputTypes: 'text',
        primitiveType: 'string',
        field: { type: 'text', attributes: {} },
      })
      expect(result.type).toBe('setValue')
      expect(result.isCustomField).toBe(true)
    })

    it('transforms cross_module action type with options', () => {
      const result = transformAvailableAction({
        type: 'CrossModuleActionRest',
        fieldName: 'cross_field',
        displayName: 'Cross Module',
        inputTypes: 'text',
        primitiveType: 'string',
        crossModuleActionTypes: [{ displayName: 'Type A', crossModuleActionType: 'type_a' }],
      })
      expect(result.type).toBe('cross_module')
      expect(result.crossModuleActionTypesOptions).toHaveLength(1)
    })
  })

  describe('transformAction', () => {
    it('transforms email action', () => {
      const result = transformAction({
        id: 1,
        type: 'EmailActionRest',
        fieldName: 'email_field',
        customField: false,
        description: 'desc',
        subject: 'subj',
        emailTemplateContent: 'content',
        groupSetActionType: 'manual',
        groupIds: [1, 2],
        emailSetActionType: 'manual',
        recepientEmails: ['a@b.com'],
        ccEmailSetActionType: 'manual',
        ccEmails: ['c@d.com'],
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.actionType).toBe('email')
      expect(result.subject).toBe('subj')
      expect(result.technicianGroups).toEqual([1, 2])
    })

    it('transforms sms action', () => {
      const result = transformAction({
        id: 1,
        type: 'SmsActionRest',
        fieldName: 'sms_field',
        description: 'desc',
        groupIds: [1],
        content: 'message',
        contactNumber: '123',
      })
      expect(result.actionType).toBe('sms')
      expect(result.content).toBe('message')
    })

    it('transforms setValue action', () => {
      const result = transformAction({
        id: 1,
        type: 'SetFieldActionRest',
        fieldName: 'status',
        customField: false,
        fieldValue: { type: 'long', value: 5 },
        setFieldActionType: 'manual',
      })
      expect(result.actionType).toBe('setValue')
    })

    it('transforms plugin action', () => {
      const result = transformAction({
        id: 1,
        type: 'PluginActionRest',
        fieldName: 'plugin_field',
        pluginIdentifier: 'plugin-1',
        inputMapping: [{ key: 'k1' }],
        outputMapping: [{ key: 'k2' }],
      })
      expect(result.actionType).toBe('plugin')
      expect(result.inputMapping).toHaveLength(1)
    })

    it('throws for unsupported type', () => {
      expect(() => transformAction({ type: 'UnsupportedRest' })).toThrow('is not supported')
    })
  })

  describe('transformActionForServer', () => {
    it('transforms email action for server', () => {
      const result = transformActionForServer({
        actionType: 'email',
        action: 'email_field',
        subject: 'subj',
        content: 'content',
        groupSetActionType: 'manual',
        technicianGroups: [1],
        emailSetActionType: 'manual',
        emails: ['a@b.com'],
        ccEmailSetActionType: 'manual',
        ccEmails: [],
        configurableKeywordForEmail: {},
      })
      expect(result.type).toBe('EmailActionRest')
      expect(result.subject).toBe('subj')
    })

    it('transforms sms action for server', () => {
      const result = transformActionForServer({
        actionType: 'sms',
        action: 'sms_field',
        technicianGroups: [1],
        content: 'msg',
        contactNumber: '123',
      })
      expect(result.type).toBe('SmsActionRest')
      expect(result.groupIds).toEqual([1])
    })

    it('transforms conversation action for server', () => {
      const result = transformActionForServer({
        actionType: 'conversation',
        action: 'conv_field',
        conversationType: 'note',
        conversationFileAttachments: [],
        conversationConsiderAsFirstResponse: false,
        conversationCopyFromParent: false,
        conversationDetails: 'details',
      })
      expect(result.type).toBe('ConversationActionRest')
      expect(result.conversationContent).toBe('details')
    })

    it('throws for unsupported type', () => {
      expect(() => transformActionForServer({ actionType: 'unknown' })).toThrow('is not supported')
    })
  })

  describe('transformIntegrationPluginMapping', () => {
    it('converts object to array with guids', () => {
      const result = transformIntegrationPluginMapping({ key1: 'val1', key2: 'val2' })
      expect(result).toHaveLength(2)
      expect(result[0].key).toBe('key1')
      expect(result[0].guid).toBe('mock-guid')
    })

    it('returns empty array for empty object', () => {
      const result = transformIntegrationPluginMapping({})
      expect(result).toEqual([])
    })
  })

  describe('transformIntegrationPluginMappingForServer', () => {
    it('converts array to object', () => {
      const result = transformIntegrationPluginMappingForServer([
        { key: 'key1', value: 'val1' },
        { key: 'key2', value: 'val2' },
      ])
      expect(result.key1).toBe('val1')
      expect(result.key2).toBe('val2')
    })

    it('returns empty object for empty array', () => {
      const result = transformIntegrationPluginMappingForServer([])
      expect(result).toEqual({})
    })
  })

  describe('transformTeamsAppAction', () => {
    it('transforms teams app action', () => {
      const result = transformTeamsAppAction({
        teams: {
          notifyEmails: ['a@b.com'],
          groupIds: [1],
          teamsContent: 'message',
          configurableKeywordForTeams: {},
        },
      })
      expect(result.notifyEmails).toEqual(['a@b.com'])
      expect(result.teamsContent).toBe('message')
    })

    it('handles missing teams object', () => {
      const result = transformTeamsAppAction({})
      expect(result.notifyEmails).toEqual([])
      expect(result.teamsContent).toBe('')
    })
  })

  describe('transformWhatsAppAction', () => {
    it('transforms whatsapp action', () => {
      const result = transformWhatsAppAction({
        whatsApp: {
          notifyNumbers: ['123'],
          groupIds: [1],
          technicianIds: [2],
          whatsAppContent: 'message',
        },
      })
      expect(result.notifyNumbers).toEqual(['123'])
      expect(result.whatsAppContent).toBe('message')
    })

    it('handles missing whatsApp object', () => {
      const result = transformWhatsAppAction({})
      expect(result.notifyNumbers).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.technicianIds).toEqual([])
      expect(result.whatsAppContent).toBe('')
    })
  })

  describe('transformTeamsAppActionForServer', () => {
    it('transforms teams app action for server', () => {
      const result = transformTeamsAppActionForServer({
        teams: {
          notifyEmails: ['a@b.com'],
          groupIds: [1],
          teamsContent: 'message',
          configurableKeywordForTeams: {},
        },
      })
      expect(result.notifyEmails).toEqual(['a@b.com'])
      expect(result.configurableKeywordForTeams).toEqual({ serverKeywords: true })
    })

    it('handles missing teams object', () => {
      const result = transformTeamsAppActionForServer({})
      expect(result.notifyEmails).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.teamsContent).toBe('')
    })
  })

  describe('transformIntegrationPluginMappingForServer - additional branches', () => {
    it('handles null input', () => {
      const result = transformIntegrationPluginMappingForServer(null)
      expect(result).toEqual({})
    })
  })

  describe('transformAction - additional action types', () => {
    it('transforms createTask action', () => {
      const result = transformAction({
        id: 1,
        type: 'CreateTaskActionRest',
        fieldName: 'task_field',
        subject: 'My Task',
        technicianId: 10,
        taskTypeId: 1,
        statusId: 2,
        priorityId: 3,
        groupId: 4,
        dueBy: 1000,
        notifyBeforeHours: 2,
        notifyBeforeHoursTimeUnit: 'hours',
        taskDescription: 'desc',
        estimatedTime: 5,
        estimatedTimeUnit: 'hours',
        associateParentEntity: true,
        fieldValueDetails: { 100: 'val' },
      })
      expect(result.actionType).toBe('task')
      expect(result.subject).toBe('My Task')
      expect(result.technicianId).toBe(10)
      expect(result.associateParentEntity).toBe(true)
    })

    it('transforms TaskActionRest (addtask) with manual set action types', () => {
      const result = transformAction({
        id: 1,
        type: 'TaskActionRest',
        fieldName: 'addtask_field',
        subject: 'Task',
        technicianSetActionType: 'manual',
        groupSetActionType: 'manual',
        technicianId: 10,
        groupId: 5,
        taskTypeId: 1,
        statusId: 2,
        priorityId: 3,
      })
      expect(result.actionType).toBe('addtask')
      expect(result.technicianId).toBe(10)
      expect(result.groupId).toBe(5)
    })

    it('transforms TaskActionRest (addtask) with from set action types', () => {
      const result = transformAction({
        id: 1,
        type: 'TaskActionRest',
        fieldName: 'addtask_field',
        subject: 'Task',
        technicianSetActionType: 'from',
        groupSetActionType: 'from',
        technicianFieldValue: { type: 'long', value: 10 },
        groupFieldValue: { type: 'long', value: 5 },
      })
      expect(result.technicianId).toBe('mock-val')
      expect(result.groupId).toBe('mock-val')
    })

    it('transforms watcher action with manual types', () => {
      const result = transformAction({
        id: 1,
        type: 'WatchersActionRest',
        fieldName: 'watcher_field',
        technicianSetActionType: 'manual',
        groupSetActionType: 'manual',
        technicianIds: [1, 2],
        technicianGroupIds: [3],
      })
      expect(result.actionType).toBe('watcher')
      expect(result.technicians).toEqual([1, 2])
      expect(result.technicianGroups).toEqual([3])
    })

    it('transforms watcher action with from types', () => {
      const result = transformAction({
        id: 1,
        type: 'WatchersActionRest',
        fieldName: 'watcher_field',
        technicianSetActionType: 'from',
        groupSetActionType: 'from',
        technicianFieldValue: { type: 'long', value: 1 },
        groupFieldValue: { type: 'long', value: 2 },
      })
      expect(result.technicians).toBe('mock-val')
      expect(result.technicianGroups).toBe('mock-val')
    })

    it('transforms api action', () => {
      const result = transformAction({
        id: 1,
        type: 'APIActionRest',
        fieldName: 'api_field',
      })
      expect(result.actionType).toBe('api')
      expect(result.apiTransformed).toBe(true)
    })

    it('transforms smart_field action', () => {
      const result = transformAction({
        id: 1,
        type: 'SmartFieldActionRest',
        fieldName: 'smart_field',
        fields: ['f1', 'f2'],
      })
      expect(result.actionType).toBe('smart_field')
      expect(result.fields).toEqual(['f1', 'f2'])
    })

    it('transforms reply_to_requester action', () => {
      const result = transformAction({
        id: 1,
        type: 'ReplyToRequesterActionRest',
        fieldName: 'reply_field',
        responseTemplateContent: 'reply content',
        attachment: [{ id: 1 }],
      })
      expect(result.actionType).toBe('reply_to_requester')
      expect(result.content).toBe('reply content')
      expect(result.fileAttachments).toEqual([{ id: 1 }])
    })

    it('transforms announcement action', () => {
      const result = transformAction({
        id: 1,
        type: 'AnnouncementActionRest',
        fieldName: 'announcement_field',
      })
      expect(result.actionType).toBe('announcement')
      expect(result.announcementTransformed).toBe(true)
    })

    it('transforms deploye_package action', () => {
      const result = transformAction({
        id: 1,
        type: 'DeploymentActionRest',
        fieldName: 'deploy_field',
      })
      expect(result.actionType).toBe('deploye_package')
      expect(result.packageDeploymentFormData).toEqual({ deploymentTransformed: true })
    })

    it('transforms app action with teams', () => {
      const result = transformAction({
        id: 1,
        type: 'AppActionRest',
        fieldName: 'app_field',
        appActionType: 'TeamsActionRest',
        appAction: 'notify',
        teams: {
          notifyEmails: ['a@b.com'],
          groupIds: [],
          teamsContent: 'msg',
          configurableKeywordForTeams: {},
        },
      })
      expect(result.actionType).toBe('app')
      expect(result.appActionType).toBe('TeamsActionRest')
      expect(result.teams).toBeDefined()
      expect(result.teams.notifyEmails).toEqual(['a@b.com'])
    })

    it('transforms app action with whatsapp', () => {
      const result = transformAction({
        id: 1,
        type: 'AppActionRest',
        fieldName: 'app_field',
        appActionType: 'WhatsAppActionRest',
        appAction: 'notify',
        whatsApp: {
          notifyNumbers: ['123'],
          groupIds: [],
          technicianIds: [],
          whatsAppContent: 'msg',
        },
      })
      expect(result.actionType).toBe('app')
      expect(result.whatsApp).toBeDefined()
      expect(result.whatsApp.notifyNumbers).toEqual(['123'])
    })

    it('transforms create_ticket action', () => {
      const result = transformAction({
        id: 1,
        type: 'CreateTicketActionRest',
        fieldName: 'ticket_field',
        serviceCatalogId: 42,
      })
      expect(result.actionType).toBe('create_ticket')
      expect(result.serviceCatalogId).toBe(42)
    })

    it('transforms conversation action', () => {
      const result = transformAction({
        id: 1,
        type: 'ConversationActionRest',
        fieldName: 'conv_field',
        conversationType: 'note',
        flotoAttachmentRestSet: [{ id: 1 }],
        noteAsFirstResponse: true,
        copyFromParent: false,
        conversationContent: 'content',
      })
      expect(result.actionType).toBe('conversation')
      expect(result.conversationType).toBe('note')
      expect(result.conversationDetails).toBe('content')
      expect(result.conversationConsiderAsFirstResponse).toBe(true)
    })

    it('transforms ticket_work action', () => {
      const result = transformAction({
        id: 1,
        type: 'TicketWorkActionRest',
        fieldName: 'work_field',
        ticketWorkType: 'work',
        fileAttachments: [{ id: 1 }],
        copyFromParent: true,
        workDetails: 'work content',
      })
      expect(result.actionType).toBe('ticket_work')
      expect(result.conversationType).toBe('work')
      expect(result.conversationDetails).toBe('work content')
      expect(result.conversationCopyFromParent).toBe(true)
    })

    it('transforms cross_module action', () => {
      const result = transformAction({
        id: 1,
        type: 'CrossModuleActionRest',
        fieldName: 'cross_field',
        crossModuleActionType: 'update',
        actionRest: [
          {
            id: 2,
            type: 'SetFieldActionRest',
            fieldName: 'status',
            fieldValue: { type: 'long', value: 5 },
            setFieldActionType: 'manual',
          },
        ],
      })
      expect(result.actionType).toBe('cross_module')
      expect(result.crossModuleActionType).toBe('update')
      expect(result.actions).toHaveLength(1)
    })

    it('transforms integration_plugin action', () => {
      const result = transformAction({
        id: 1,
        type: 'IntegrationPluginActionRest',
        fieldName: 'integration_field',
        appId: 'app1',
        appInstanceId: 'inst1',
        inputMapping: { key1: 'val1' },
        outputMapping: { key2: 'val2' },
      })
      expect(result.actionType).toBe('integration_plugin')
      expect(result.appId).toBe('app1')
      expect(result.inputMapping).toHaveLength(1)
      expect(result.outputMapping).toHaveLength(1)
    })

    it('transforms note action', () => {
      const result = transformAction({
        id: 1,
        type: 'NoteActionRest',
        fieldName: 'note_field',
        noteName: 'My Note',
        noteDescription: 'Note desc',
      })
      expect(result.actionType).toBe('note')
      expect(result.noteName).toBe('My Note')
      expect(result.noteDescription).toBe('Note desc')
    })

    it('transforms module_relation action', () => {
      const result = transformAction({
        id: 1,
        type: 'ModuleRelationActionRest',
        fieldName: 'relation_field',
        destinationModel: 'change',
        qualification: {},
      })
      expect(result.actionType).toBe('module_relation')
      expect(result.moduleName).toBe('change')
      expect(result.qualifications).toEqual({ clientQual: true })
    })

    it('preserves excludedTechnicianIds for custom_field action when present', () => {
      const result = transformAction({
        id: 1,
        type: 'CustomFieldActionRest',
        fieldName: 'set_auto_assignment_round_robin',
        excludedTechnicianIds: [10, 20],
      })
      expect(result.actionType).toBe('custom_field')
      expect(result.excludedTechnicianIds).toEqual([10, 20])
    })

    it('omits excludedTechnicianIds for custom_field when not an array', () => {
      const result = transformAction({
        id: 1,
        type: 'CustomFieldActionRest',
        fieldName: 'set_auto_assignment_round_robin',
      })
      expect(result).not.toHaveProperty('excludedTechnicianIds')
    })

    it('transforms email action with from set action types', () => {
      const result = transformAction({
        id: 1,
        type: 'EmailActionRest',
        fieldName: 'email_field',
        subject: 'subj',
        emailTemplateContent: 'content',
        groupSetActionType: 'from',
        groupFieldValue: { type: 'field', value: 'groupField' },
        emailSetActionType: 'from',
        emailFieldValue: { type: 'field', value: 'emailField' },
        ccEmailSetActionType: 'from',
        ccEmailFieldValue: { type: 'field', value: 'ccField' },
        configurableKeywordForEmail: { key1: 'val1' },
      })
      expect(result.technicianGroups).toBe('mock-val')
      expect(result.emails).toBe('mock-val')
      expect(result.ccEmails).toBe('mock-val')
      expect(result.configurableKeywordForEmail).toHaveLength(1)
    })
  })

  describe('transformActionForServer - additional action types', () => {
    it('transforms setValue action for server', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        isCustomField: false,
        setFieldActionType: 'manual',
        valueType: 'long',
        value: 5,
      })
      expect(result.type).toBe('SetFieldActionRest')
      expect(result.fieldValue).toBeDefined()
      expect(result.setFieldActionType).toBe('manual')
      expect(result.childModel).toBeNull()
    })

    it('transforms setValue action with from setFieldActionType', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        isCustomField: false,
        setFieldActionType: 'from',
        valueType: 'long',
        value: 'someField',
      })
      expect(result.fieldValue).toBeDefined()
    })

    it('transforms setValue action with same_as setFieldActionType', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        isCustomField: false,
        setFieldActionType: 'same_as',
        valueType: 'long',
        value: 'someField',
      })
      expect(result.fieldValue).toBeDefined()
    })

    it('transforms setValue action with childModel from dot notation', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'task.statusId',
        isCustomField: false,
        setFieldActionType: 'manual',
        valueType: 'long',
        value: 5,
      })
      expect(result.childModel).toBe('task')
    })

    it('transforms task action for server', () => {
      const result = transformActionForServer({
        actionType: 'task',
        action: 'task_field',
        subject: 'Task',
        technicianId: 10,
        taskTypeId: 1,
        statusId: 2,
        priorityId: 3,
        groupId: 4,
        dueBy: 1000,
        notifyBeforeHours: 2,
        notifyBeforeHoursTimeUnit: 'hours',
        taskDescription: 'desc',
        estimatedTime: 5,
        estimatedTimeUnit: 'hours',
        associateParentEntity: true,
        fieldValueDetails: {},
      })
      expect(result.type).toBe('CreateTaskActionRest')
      expect(result.subject).toBe('Task')
      expect(result.technicianId).toBe(10)
    })

    it('transforms addtask action for server with manual types', () => {
      const result = transformActionForServer({
        actionType: 'addtask',
        action: 'addtask_field',
        subject: 'Task',
        technicianSetActionType: 'manual',
        groupSetActionType: 'manual',
        technicianId: 10,
        groupId: 5,
        taskTypeId: 1,
      })
      expect(result.type).toBe('TaskActionRest')
      expect(result.technicianId).toBe(10)
      expect(result.groupId).toBe(5)
    })

    it('transforms addtask action for server with from types', () => {
      const result = transformActionForServer({
        actionType: 'addtask',
        action: 'addtask_field',
        subject: 'Task',
        technicianSetActionType: 'from',
        groupSetActionType: 'from',
        technicianId: 'techField',
        groupId: 'groupField',
      })
      expect(result.type).toBe('TaskActionRest')
      expect(result.technicianFieldValue).toBeDefined()
      expect(result.groupFieldValue).toBeDefined()
      expect(result).not.toHaveProperty('technicianId')
      expect(result).not.toHaveProperty('groupId')
    })

    it('transforms watcher action for server with manual types', () => {
      const result = transformActionForServer({
        actionType: 'watcher',
        action: 'watcher_field',
        technicianSetActionType: 'manual',
        groupSetActionType: 'manual',
        technicians: [1, 2],
        technicianGroups: [3],
      })
      expect(result.type).toBe('WatchersActionRest')
      expect(result.technicianIds).toEqual([1, 2])
      expect(result.technicianGroupIds).toEqual([3])
    })

    it('transforms watcher action for server with from types', () => {
      const result = transformActionForServer({
        actionType: 'watcher',
        action: 'watcher_field',
        technicianSetActionType: 'from',
        groupSetActionType: 'from',
        technicians: 'techField',
        technicianGroups: 'groupField',
      })
      expect(result.type).toBe('WatchersActionRest')
      expect(result.technicianFieldValue).toBeDefined()
      expect(result.groupFieldValue).toBeDefined()
    })

    it('transforms plugin action for server', () => {
      const result = transformActionForServer({
        actionType: 'plugin',
        action: 'plugin_field',
        pluginIdentifier: 'plugin-1',
        inputMapping: [{ key: 'k1' }],
        outputMapping: [{ key: 'k2' }],
      })
      expect(result.type).toBe('PluginActionRest')
      expect(result.pluginIdentifier).toBe('plugin-1')
      expect(result.inputMapping).toEqual([{ key: 'k1' }])
    })

    it('transforms api action for server', () => {
      const result = transformActionForServer({
        actionType: 'api',
        action: 'api_field',
      })
      expect(result.type).toBe('APIActionRest')
      expect(result.apiServerTransformed).toBe(true)
    })

    it('transforms smart_field action for server', () => {
      const result = transformActionForServer({
        actionType: 'smart_field',
        action: 'smart_field',
        fields: ['f1'],
      })
      expect(result.type).toBe('SmartFieldActionRest')
      expect(result.fields).toEqual(['f1'])
    })

    it('transforms reply_to_requester action for server', () => {
      const result = transformActionForServer({
        actionType: 'reply_to_requester',
        action: 'reply_field',
        content: 'reply text',
        fileAttachments: [{ id: 1 }],
      })
      expect(result.type).toBe('ReplyToRequesterActionRest')
      expect(result.responseTemplateContent).toBe('reply text')
      expect(result.attachment).toEqual([{ id: 1 }])
    })

    it('transforms announcement action for server', () => {
      const result = transformActionForServer({
        actionType: 'announcement',
        action: 'announcement_field',
      })
      expect(result.type).toBe('AnnouncementActionRest')
      expect(result.announcementServerTransformed).toBe(true)
    })

    it('transforms deploye_package action for server', () => {
      const result = transformActionForServer({
        actionType: 'deploye_package',
        action: 'deploy_field',
        packageDeploymentFormData: { config: 'data' },
      })
      expect(result.type).toBe('DeploymentActionRest')
      expect(result.deploymentServerTransformed).toBe(true)
    })

    it('transforms app action for server with teams', () => {
      const result = transformActionForServer({
        actionType: 'app',
        action: 'app_field',
        appActionType: 'TeamsActionRest',
        appAction: 'notify',
        teams: {
          notifyEmails: [],
          groupIds: [],
          teamsContent: '',
          configurableKeywordForTeams: {},
        },
      })
      expect(result.type).toBe('AppActionRest')
      expect(result.enable).toBe(true)
      expect(result.teams).toBeDefined()
    })

    it('transforms app action for server with whatsapp', () => {
      const result = transformActionForServer({
        actionType: 'app',
        action: 'app_field',
        appActionType: 'WhatsAppActionRest',
        appAction: 'notify',
        whatsApp: { notifyNumbers: [], groupIds: [], technicianIds: [], whatsAppContent: '' },
      })
      expect(result.type).toBe('AppActionRest')
      expect(result.whatsApp).toBeDefined()
    })

    it('transforms create_ticket action for server', () => {
      const result = transformActionForServer({
        actionType: 'create_ticket',
        action: 'ticket_field',
        serviceCatalogId: 42,
      })
      expect(result.type).toBe('CreateTicketActionRest')
      expect(result.serviceCatalogId).toBe(42)
    })

    it('transforms ticket_work action for server', () => {
      const result = transformActionForServer({
        actionType: 'ticket_work',
        action: 'work_field',
        conversationType: 'work',
        conversationFileAttachments: [{ id: 1 }],
        conversationCopyFromParent: false,
        conversationDetails: 'details',
      })
      expect(result.type).toBe('TicketWorkActionRest')
      expect(result.ticketWorkType).toBe('work')
      expect(result.workDetails).toBe('details')
    })

    it('transforms cross_module action for server', () => {
      const result = transformActionForServer({
        actionType: 'cross_module',
        action: 'cross_field',
        crossModuleActionType: 'update',
        actions: [
          {
            actionType: 'setValue',
            action: 'statusId',
            isCustomField: false,
            setFieldActionType: 'manual',
            valueType: 'long',
            value: 5,
          },
        ],
      })
      expect(result.type).toBe('CrossModuleActionRest')
      expect(result.actionRest).toHaveLength(1)
      expect(result.crossModuleActionType).toBe('update')
    })

    it('transforms integration_plugin action for server', () => {
      const result = transformActionForServer({
        actionType: 'integration_plugin',
        action: 'integration_field',
        appId: 'app1',
        appInstanceId: 'inst1',
        inputMapping: [{ key: 'k1', value: 'v1' }],
        outputMapping: [{ key: 'k2', value: 'v2' }],
      })
      expect(result.type).toBe('IntegrationPluginActionRest')
      expect(result.appId).toBe('app1')
      expect(result.inputMapping).toEqual({ k1: 'v1' })
      expect(result.outputMapping).toEqual({ k2: 'v2' })
    })

    it('transforms note action for server', () => {
      const result = transformActionForServer({
        actionType: 'note',
        action: 'note_field',
        noteName: 'My Note',
        noteDescription: 'desc',
      })
      expect(result.type).toBe('NoteActionRest')
      expect(result.noteName).toBe('My Note')
    })

    it('transforms module_relation action for server', () => {
      const result = transformActionForServer({
        actionType: 'module_relation',
        action: 'relation_field',
        moduleName: 'change',
        qualifications: {},
      })
      expect(result.type).toBe('ModuleRelationActionRest')
      expect(result.destinationModel).toBe('change')
      expect(result.qualification).toEqual({ serverQual: true })
    })

    it('includes id when present', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        id: 99,
        isCustomField: false,
        setFieldActionType: 'manual',
        valueType: 'long',
        value: 5,
      })
      expect(result.id).toBe(99)
    })

    it('omits id when not present', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        isCustomField: false,
        setFieldActionType: 'manual',
        valueType: 'long',
        value: 5,
      })
      expect(result).not.toHaveProperty('id')
    })

    it('transforms email action for server with from group/email/cc types', () => {
      const result = transformActionForServer({
        actionType: 'email',
        action: 'email_field',
        subject: 'subj',
        content: 'content',
        groupSetActionType: 'from',
        technicianGroups: 'groupField',
        emailSetActionType: 'from',
        emails: 'emailField',
        ccEmailSetActionType: 'from',
        ccEmails: 'ccField',
        configurableKeywordForEmail: {},
      })
      expect(result.groupFieldValue).toBeDefined()
      expect(result).not.toHaveProperty('groupIds')
      expect(result.emailFieldValue).toBeDefined()
      expect(result).not.toHaveProperty('recepientEmails')
      expect(result.ccEmailFieldValue).toBeDefined()
    })

    it('includes excludedTechnicianIds for custom_field action when array', () => {
      const result = transformActionForServer({
        actionType: 'custom_field',
        action: 'set_auto_assignment_round_robin',
        excludedTechnicianIds: [10, 20],
      })
      expect(result.type).toBe('CustomFieldActionRest')
      expect(result.excludedTechnicianIds).toEqual([10, 20])
    })

    it('omits excludedTechnicianIds for custom_field when not an array', () => {
      const result = transformActionForServer({
        actionType: 'custom_field',
        action: 'set_auto_assignment_round_robin',
      })
      expect(result).not.toHaveProperty('excludedTechnicianIds')
    })

    it('omits excludedTechnicianIds for non-custom_field action types', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        isCustomField: false,
        setFieldActionType: 'manual',
        valueType: 'long',
        value: 5,
        excludedTechnicianIds: [10],
      })
      expect(result).not.toHaveProperty('excludedTechnicianIds')
    })

    it('includes customField for non-email/non-task/non-sms action types', () => {
      const result = transformActionForServer({
        actionType: 'setValue',
        action: 'statusId',
        isCustomField: true,
        setFieldActionType: 'manual',
        valueType: 'long',
        value: 5,
      })
      expect(result.customField).toBe(true)
    })
  })

  describe('transformAvailableAction - additional branches', () => {
    it('transforms action with number field and allowDecimal', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Num Field',
        customField: true,
        inputTypes: 'text',
        primitiveType: 'integer',
        field: { type: 'number', attributes: { allowDecimal: true } },
      })
      expect(result.valueType).toBe('double')
    })

    it('transforms action with number field without allowDecimal', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Num Field',
        customField: true,
        inputTypes: 'text',
        primitiveType: 'integer',
        field: { type: 'number', attributes: { allowDecimal: false } },
      })
      expect(result.valueType).toBe('integer')
    })

    it('transforms action with checkbox field type sets multiple to true', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Check Field',
        customField: true,
        inputTypes: 'text',
        primitiveType: 'string',
        field: { type: 'checkbox', attributes: {} },
      })
      expect(result.multiple).toBe(true)
    })

    it('transforms action with appActionDetails', () => {
      const result = transformAvailableAction({
        type: 'AppActionRest',
        fieldName: 'app_field',
        displayName: 'App',
        inputTypes: 'text',
        primitiveType: 'string',
        appActionDetails: [
          {
            appActionType: 'teams',
            actionDetails: [
              {
                customField: false,
                displayName: 'Email',
                fieldName: 'email',
                type: 'EmailActionRest',
              },
            ],
          },
        ],
      })
      expect(result.appActionDetails).toHaveLength(1)
      expect(result.appActionDetails[0].actionDetails[0].key).toBe('email')
      expect(result.appActionDetails[0].actionDetails[0].type).toBe('email')
    })

    it('transforms action with associatedFromDetails', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
        associatedFromDetails: [{ displayName: 'Requester', associatedFromType: 'requester' }],
      })
      expect(result.associatedFromDetailsOptions).toHaveLength(1)
      expect(result.associatedFromDetailsOptions[0].key).toBe('requester')
    })

    it('transforms action with fieldActionTypeDetails', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
        fieldActionTypeDetails: [{ displayName: 'Set', setFieldActionType: 'set' }],
      })
      expect(result.fieldActionTypeOptions).toHaveLength(1)
      expect(result.fieldActionTypeOptions[0].key).toBe('set')
      expect(result.fieldActionTypeOptions[0].text).toBe('Set')
    })

    it('transforms action with fieldDetails', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
        fieldDetails: [{ displayName: 'Status', referencedField: 'statusId' }],
      })
      expect(result.fieldDetailsOptions).toHaveLength(1)
      expect(result.fieldDetailsOptions[0].key).toBe('statusId')
    })

    it('includes crossModuleAction flag', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
        crossModuleAction: true,
      })
      expect(result.crossModuleAction).toBe(true)
    })

    it('defaults crossModuleAction to false when absent', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
      })
      expect(result.crossModuleAction).toBe(false)
    })

    it('handles null fieldActionTypeDetails and fieldDetails', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
        fieldActionTypeDetails: null,
        fieldDetails: null,
        appActionDetails: null,
        associatedFromDetails: null,
      })
      expect(result.fieldActionTypeOptions).toEqual([])
      expect(result.fieldDetailsOptions).toEqual([])
      expect(result.appActionDetails).toEqual([])
      expect(result.associatedFromDetailsOptions).toEqual([])
    })

    it('transforms fieldActionTypeMap with nested data', () => {
      const result = transformAvailableAction({
        type: 'SetFieldActionRest',
        fieldName: 'field1',
        displayName: 'Field',
        inputTypes: 'text',
        primitiveType: 'string',
        fieldActionTypeMap: {
          statusId: [{ displayName: 'Set', setFieldActionType: 'set' }],
        },
        fieldDetailsMap: {
          statusId: [{ displayName: 'Priority', referencedField: 'priorityId' }],
        },
      })
      expect(result.fieldActionTypeMap.statusId).toHaveLength(1)
      expect(result.fieldActionTypeMap.statusId[0].key).toBe('set')
      expect(result.fieldDetailsMap.statusId).toHaveLength(1)
      expect(result.fieldDetailsMap.statusId[0].key).toBe('priorityId')
    })
  })
})
