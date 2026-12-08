import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gen-id') }))
vi.mock('../advanced-workflow', () => ({ ENUM_FIELD_MAPPINGS: {} }))
// `../form` and `@data/form` resolve to the same module and the source imports from both,
// so one mock has to cover every export it pulls in.
vi.mock('@data/form', () => ({
  transformField: vi.fn((f) => f),
  buildInputTypeForField: vi.fn(() => 'text'),
  getAdditionalFieldProps: vi.fn(() => ({})),
  transformApiField: vi.fn((a) => a),
  transformApiFieldForServer: vi.fn((a) => a),
}))
vi.mock('@data/announcement', () => ({
  transformAnnouncement: vi.fn((a) => a),
  transformAnnouncementForServer: vi.fn((a) => a),
}))
vi.mock('@data/remote-deployment', () => ({
  transformRemoteDeploymentForDetail: vi.fn((a) => a),
  transformRemoteDeploymentForServer: vi.fn((a) => a),
}))
vi.mock('../qualification', () => ({
  dropdownTypeMap: {},
  transformQualificationForServer: vi.fn((q) => q),
  transformQualification: vi.fn((q) => q),
}))
vi.mock('@data/print-template', () => ({
  transformConfigurableKeywords: vi.fn((key, data) => ({ key, data })),
  transformConfigurableKeywordsForServer: vi.fn(() => ({})),
}))
vi.mock('../workflow-qualification', () => ({
  transformValueTypeForServer: vi.fn((type, val) => ({ value: { type, value: val } })),
  transformValueType: vi.fn((f) => ({ value: f?.value, valueType: f?.type || 'string' })),
}))

import {
  transformWhatsAppAction,
  transformTeamsAppAction,
  transformTeamsAppActionForServer,
  transformGoogleChatAppAction,
  transformGoogleChatAppActionForServer,
  transformIntegrationPluginMapping,
  transformIntegrationPluginMappingForServer,
  transformActionForServer,
  transformAvailableAction,
  transformAction,
  transformExpressionForServer,
  transformExpressionFromServer,
  restoreContentExpression,
  isExpressionObject,
} from '../advanced-action.js'
import { generateId } from '@utils/id'

describe('advanced-action data transforms', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('transformWhatsAppAction', () => {
    it('returns all fields from action.whatsApp', () => {
      const result = transformWhatsAppAction({
        whatsApp: {
          notifyNumbers: ['+1234'],
          groupIds: [1, 2],
          technicianIds: [10],
          whatsAppContent: 'Hello',
          whatsAppTemplateName: 'my-template',
        },
      })
      expect(result.notifyNumbers).toEqual(['+1234'])
      expect(result.groupIds).toEqual([1, 2])
      expect(result.technicianIds).toEqual([10])
      expect(result.whatsAppContent).toBe('Hello')
      expect(result.whatsAppTemplateName).toBe('my-template')
    })

    it('preserves whatsAppTemplateName when provided', () => {
      const result = transformWhatsAppAction({
        whatsApp: { whatsAppTemplateName: 'template-v2' },
      })
      expect(result.whatsAppTemplateName).toBe('template-v2')
    })

    it('defaults whatsAppTemplateName to empty string when absent', () => {
      const result = transformWhatsAppAction({ whatsApp: { whatsAppContent: 'Hello' } })
      expect(result.whatsAppTemplateName).toBe('')
    })

    it('defaults all fields to empty when whatsApp key is absent', () => {
      const result = transformWhatsAppAction({})
      expect(result.notifyNumbers).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.technicianIds).toEqual([])
      expect(result.whatsAppContent).toBe('')
      expect(result.whatsAppTemplateName).toBe('')
      expect(result.contentKeywords).toEqual([])
    })

    it('extracts contentKeywords matching {#...#} pattern from whatsAppContent', () => {
      const result = transformWhatsAppAction({
        whatsApp: { whatsAppContent: 'Hi {#firstName#} and {#lastName#}' },
      })
      expect(result.contentKeywords).toContain('{#firstName#}')
      expect(result.contentKeywords).toContain('{#lastName#}')
      expect(result.contentKeywords).toHaveLength(2)
    })

    it('returns empty contentKeywords when no {#...#} patterns present', () => {
      const result = transformWhatsAppAction({ whatsApp: { whatsAppContent: 'plain text' } })
      expect(result.contentKeywords).toEqual([])
    })

    it('deduplicates repeated keywords in contentKeywords', () => {
      const result = transformWhatsAppAction({
        whatsApp: { whatsAppContent: '{#name#} and {#name#}' },
      })
      expect(result.contentKeywords).toEqual(['{#name#}'])
    })
  })

  describe('transformTeamsAppAction', () => {
    it('extracts notifyEmails, groupIds, teamsContent from action.teams', () => {
      const result = transformTeamsAppAction({
        teams: {
          notifyEmails: ['a@b.com'],
          groupIds: [5],
          teamsContent: '<p>Hello</p>',
          configurableKeywordForTeams: {},
        },
      })
      expect(result.notifyEmails).toEqual(['a@b.com'])
      expect(result.groupIds).toEqual([5])
      expect(result.teamsContent).toBe('<p>Hello</p>')
    })

    it('defaults to empty values when teams key is absent', () => {
      const result = transformTeamsAppAction({})
      expect(result.notifyEmails).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.teamsContent).toBe('')
      expect(result.configurableKeywordForTeams).toEqual([])
    })
  })

  describe('transformTeamsAppActionForServer', () => {
    it('includes contentKeywords extracted from teamsContent', () => {
      const result = transformTeamsAppActionForServer({
        teams: { teamsContent: 'Hi {#name#}', notifyEmails: [], groupIds: [] },
      })
      expect(result.contentKeywords).toContain('{#name#}')
      expect(result.teamsContent).toBe('Hi {#name#}')
    })

    it('defaults to empty when teams is absent', () => {
      const result = transformTeamsAppActionForServer({})
      expect(result.notifyEmails).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.teamsContent).toBe('')
    })
  })

  describe('transformGoogleChatAppAction', () => {
    it('extracts notifyEmails, groupIds, googleChatContent', () => {
      const result = transformGoogleChatAppAction({
        googleChat: { notifyEmails: ['x@y.com'], groupIds: [3], googleChatContent: 'msg' },
      })
      expect(result.notifyEmails).toEqual(['x@y.com'])
      expect(result.groupIds).toEqual([3])
      expect(result.googleChatContent).toBe('msg')
    })

    it('defaults to empty values when googleChat is absent', () => {
      const result = transformGoogleChatAppAction({})
      expect(result.notifyEmails).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.googleChatContent).toBe('')
    })
  })

  describe('transformGoogleChatAppActionForServer', () => {
    it('includes contentKeywords extracted from googleChatContent', () => {
      const result = transformGoogleChatAppActionForServer({
        googleChat: {
          googleChatContent: 'Hello {#ticket#}',
          notifyEmails: ['a@b.com'],
          groupIds: [1],
        },
      })
      expect(result.contentKeywords).toContain('{#ticket#}')
      expect(result.googleChatContent).toBe('Hello {#ticket#}')
    })

    it('defaults to empty when googleChat is absent', () => {
      const result = transformGoogleChatAppActionForServer({})
      expect(result.notifyEmails).toEqual([])
      expect(result.groupIds).toEqual([])
      expect(result.googleChatContent).toBe('')
    })
  })

  describe('transformIntegrationPluginMapping', () => {
    it('converts key-value object to array with guid per entry', () => {
      const result = transformIntegrationPluginMapping({ field1: 'val1', field2: 'val2' })
      expect(result).toHaveLength(2)
      expect(result[0]).toMatchObject({ key: 'field1', value: 'val1', guid: 'gen-id' })
      expect(result[1]).toMatchObject({ key: 'field2', value: 'val2', guid: 'gen-id' })
    })

    it('returns empty array for empty mapping', () => {
      expect(transformIntegrationPluginMapping({})).toEqual([])
    })
  })

  describe('transformIntegrationPluginMappingForServer', () => {
    it('converts array of {key, value} back to object', () => {
      const result = transformIntegrationPluginMappingForServer([
        { key: 'a', value: 'x' },
        { key: 'b', value: 'y' },
      ])
      expect(result).toEqual({ a: 'x', b: 'y' })
    })

    it('returns empty object for empty array', () => {
      expect(transformIntegrationPluginMappingForServer([])).toEqual({})
    })

    it('returns empty object for null/undefined input', () => {
      expect(transformIntegrationPluginMappingForServer(null)).toEqual({})
    })
  })

  // Exercises transformGroupArrayForServer (private) via the manual_approval
  // path of transformActionForServer. Covers the fix where a `reference` item
  // whose value is an array must be unwrapped to its first element before
  // conversion (ask-for-approver node sends references inside an array field).
  describe('transformActionForServer — manual_approval group arrays', () => {
    it('unwraps an array-valued reference item to its first element', () => {
      const result = transformActionForServer({
        actionType: 'manual_approval',
        subject: 'Approve',
        stages: [
          {
            approvalType: 'anyone',
            description: 'd',
            users: [
              {
                valueOriginType: 'reference',
                value: ['$.ReferenceValueRest.abc'],
              },
            ],
            requesterGroups: [],
            technicianGroups: [],
          },
        ],
      })
      // The mocked transformValueTypeForServer returns { value: { value: <arg> } },
      // so allValues collects exactly the unwrapped first element — NOT a nested array.
      expect(result.approvalStages[0].approverIds).toEqual({
        type: 'ListLongValueRest',
        value: ['$.ReferenceValueRest.abc'],
      })
    })

    it('passes a non-array reference value through unchanged (false branch)', () => {
      const result = transformActionForServer({
        actionType: 'manual_approval',
        subject: 'Approve',
        stages: [
          {
            users: [{ valueOriginType: 'reference', value: '$.ReferenceValueRest.str' }],
            requesterGroups: [],
            technicianGroups: [],
          },
        ],
      })
      expect(result.approvalStages[0].approverIds).toEqual({
        type: 'ListLongValueRest',
        value: ['$.ReferenceValueRest.str'],
      })
    })

    it('spreads direct array values without unwrapping', () => {
      const result = transformActionForServer({
        actionType: 'manual_approval',
        subject: 'Approve',
        stages: [
          {
            users: [],
            requesterGroups: [{ valueOriginType: 'direct', value: [1, 2, 3] }],
            technicianGroups: [],
          },
        ],
      })
      expect(result.approvalStages[0].requesterGroupIds).toEqual({
        type: 'ListLongValueRest',
        value: [1, 2, 3],
      })
    })

    it('returns an empty ListLongValueRest for an empty group array', () => {
      const result = transformActionForServer({
        actionType: 'manual_approval',
        subject: 'Approve',
        stages: [{ users: [], requesterGroups: [], technicianGroups: [] }],
      })
      expect(result.approvalStages[0].technicianGroupIds).toEqual({
        type: 'ListLongValueRest',
        value: [],
      })
    })
  })

  describe('transformActionForServer — email/cc rows', () => {
    const emailAction = (overrides = {}) => ({
      actionType: 'email',
      subject: 's',
      content: '',
      emailSetActionType: 'to',
      ccEmailSetActionType: 'to',
      groupSetActionType: 'to',
      technicianGroups: [],
      ...overrides,
    })

    it('flattens direct + reference rows into one mixed recepientEmails list', () => {
      const result = transformActionForServer(
        emailAction({
          emails: [
            { guid: 'g1', value: ['a@b.com', 'c@d.com'], valueOriginType: 'direct' },
            { guid: 'g2', value: '$.ReferenceValueRest.{{n.email}}', valueOriginType: 'reference' },
          ],
        })
      )
      expect(result.recepientEmails).toEqual([
        'a@b.com',
        'c@d.com',
        '$.ReferenceValueRest.{{n.email}}',
      ])
    })

    it('unwraps an array-wrapped reference row value to its first element', () => {
      const result = transformActionForServer(
        emailAction({
          emails: [{ guid: 'g1', value: ['$.ReferenceValueRest.x'], valueOriginType: 'reference' }],
        })
      )
      expect(result.recepientEmails).toEqual(['$.ReferenceValueRest.x'])
    })

    it('dedupes repeated values across rows (uniq)', () => {
      const result = transformActionForServer(
        emailAction({
          emails: [
            { guid: 'g1', value: ['a@b.com', 'a@b.com'], valueOriginType: 'direct' },
            { guid: 'g2', value: '$.ref', valueOriginType: 'reference' },
            { guid: 'g3', value: '$.ref', valueOriginType: 'reference' },
          ],
        })
      )
      expect(result.recepientEmails).toEqual(['a@b.com', '$.ref'])
    })

    it('skips empty reference rows', () => {
      const result = transformActionForServer(
        emailAction({
          emails: [
            { guid: 'g1', value: ['a@b.com'], valueOriginType: 'direct' },
            { guid: 'g2', value: '', valueOriginType: 'reference' },
          ],
        })
      )
      expect(result.recepientEmails).toEqual(['a@b.com'])
    })

    it('tolerates a legacy flat string array', () => {
      const result = transformActionForServer(emailAction({ emails: ['a@b.com'] }))
      expect(result.recepientEmails).toEqual(['a@b.com'])
    })

    it('serializes ccEmails rows the same way', () => {
      const result = transformActionForServer(
        emailAction({
          emails: [],
          ccEmails: [
            { guid: 'g1', value: ['cc@x.com'], valueOriginType: 'direct' },
            { guid: 'g2', value: '$.ref.cc', valueOriginType: 'reference' },
          ],
        })
      )
      expect(result.ccEmails).toEqual(['cc@x.com', '$.ref.cc'])
    })

    it('legacy in-memory reference shape still serializes as an array', () => {
      const result = transformActionForServer(
        emailAction({
          emailValueOriginType: 'reference',
          emailReference: '$.ref.legacy',
          emails: [],
        })
      )
      expect(result.recepientEmails).toEqual(['$.ref.legacy'])
    })
  })

  describe('transformAction — email/cc rows from server', () => {
    const serverEmailAction = (overrides = {}) => ({
      type: 'EmailActionRest',
      subject: 's',
      emailTemplateContent: '',
      emailSetActionType: 'to',
      ccEmailSetActionType: 'to',
      groupSetActionType: 'to',
      groupIds: [],
      ...overrides,
    })

    it('splits a mixed recepientEmails list into a direct row plus reference rows', () => {
      const result = transformAction(
        serverEmailAction({
          recepientEmails: ['a@b.com', '$.ReferenceValueRest.one', '$.ReferenceValueRest.two'],
        })
      )
      expect(result.emails).toEqual([
        { guid: 'gen-id', value: ['a@b.com'], valueOriginType: 'direct' },
        { guid: 'gen-id', value: '$.ReferenceValueRest.one', valueOriginType: 'reference' },
        { guid: 'gen-id', value: '$.ReferenceValueRest.two', valueOriginType: 'reference' },
      ])
    })

    it('wraps a legacy single reference string into one reference row', () => {
      const result = transformAction(
        serverEmailAction({
          emailValueOriginType: 'reference',
          recepientEmails: '$.ReferenceValueRest.legacy',
        })
      )
      expect(result.emails).toEqual([
        { guid: 'gen-id', value: '$.ReferenceValueRest.legacy', valueOriginType: 'reference' },
      ])
    })

    it('seeds one empty direct row when recepientEmails is empty', () => {
      const result = transformAction(serverEmailAction({ recepientEmails: [] }))
      expect(result.emails).toEqual([{ guid: 'gen-id', value: [], valueOriginType: 'direct' }])
    })

    it('converts ccEmails the same way', () => {
      const result = transformAction(
        serverEmailAction({ ccEmails: ['cc@x.com', '$.ReferenceValueRest.cc'] })
      )
      expect(result.ccEmails).toEqual([
        { guid: 'gen-id', value: ['cc@x.com'], valueOriginType: 'direct' },
        { guid: 'gen-id', value: '$.ReferenceValueRest.cc', valueOriginType: 'reference' },
      ])
    })

    it("normalizes legacy 'from' set-action type to 'to' (reference absorbed into rows)", () => {
      const result = transformAction(
        serverEmailAction({
          emailSetActionType: 'from',
          emailFieldValue: { type: 'FieldValueRest', value: '$.ReferenceValueRest.field' },
        })
      )
      expect(result.emailSetActionType).toBe('to')
      expect(result.emails).toEqual([
        { guid: 'gen-id', value: '$.ReferenceValueRest.field', valueOriginType: 'reference' },
      ])
    })

    it('round-trips: server list → rows → server list', () => {
      const fromServer = transformAction(
        serverEmailAction({
          recepientEmails: ['a@b.com', '$.ReferenceValueRest.one'],
          ccEmails: ['$.ReferenceValueRest.cc'],
        })
      )
      const backToServer = transformActionForServer({
        ...fromServer,
        actionType: 'email',
        content: '',
        technicianGroups: [],
      })
      expect(backToServer.recepientEmails).toEqual(['a@b.com', '$.ReferenceValueRest.one'])
      expect(backToServer.ccEmails).toEqual(['$.ReferenceValueRest.cc'])
    })
  })

  describe('sms contactNumber rows', () => {
    it('transformActionForServer flattens rows into one mixed contactNumber list', () => {
      const result = transformActionForServer({
        actionType: 'sms',
        content: '',
        technicianGroups: [],
        contactNumber: [
          { guid: 'g1', value: ['+111', '+222'], valueOriginType: 'direct' },
          {
            guid: 'g2',
            value: '$.ReferenceValueRest.{{n.contactNo}}',
            valueOriginType: 'reference',
          },
        ],
      })
      expect(result.contactNumber).toEqual(['+111', '+222', '$.ReferenceValueRest.{{n.contactNo}}'])
    })

    it('transformAction splits a mixed server list into rows', () => {
      const result = transformAction({
        type: 'SmsActionRest',
        content: '',
        groupIds: [],
        contactNumber: ['+111', '$.ReferenceValueRest.{{n.contactNo}}'],
      })
      expect(result.contactNumber).toEqual([
        { guid: 'gen-id', value: ['+111'], valueOriginType: 'direct' },
        {
          guid: 'gen-id',
          value: '$.ReferenceValueRest.{{n.contactNo}}',
          valueOriginType: 'reference',
        },
      ])
    })

    it('transformAction wraps a legacy single reference string into a reference row', () => {
      const result = transformAction({
        type: 'SmsActionRest',
        content: '',
        groupIds: [],
        contactNumber: '$.ReferenceValueRest.{{n.contactNo}}',
      })
      expect(result.contactNumber).toEqual([
        {
          guid: 'gen-id',
          value: '$.ReferenceValueRest.{{n.contactNo}}',
          valueOriginType: 'reference',
        },
      ])
    })

    it('round-trips: server list → rows → server list', () => {
      const fromServer = transformAction({
        type: 'SmsActionRest',
        content: '',
        groupIds: [],
        contactNumber: ['+111', '$.ReferenceValueRest.{{n.c}}'],
      })
      const backToServer = transformActionForServer({
        ...fromServer,
        actionType: 'sms',
        content: '',
      })
      expect(backToServer.contactNumber).toEqual(['+111', '$.ReferenceValueRest.{{n.c}}'])
    })
  })

  describe('childModel handling', () => {
    describe('transformAvailableAction', () => {
      it('carries childModel from the action', () => {
        const result = transformAvailableAction({
          type: 'SetFieldActionRest',
          fieldName: 'serialNumber',
          childModel: 'hardware_property_group',
          displayName: 'Serial Number',
          primitiveType: 'string',
        })
        expect(result.childModel).toBe('hardware_property_group')
      })

      it('defaults childModel to null when absent', () => {
        const result = transformAvailableAction({
          type: 'SetFieldActionRest',
          fieldName: 'serialNumber',
          displayName: 'Serial Number',
          primitiveType: 'string',
        })
        expect(result.childModel).toBeNull()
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
          primitiveType: 'string',
          field: { type, attributes: { allowDecimal } },
        })
        expect(result.valueType).toBe(expected)
      })
    })

    describe('transformAction', () => {
      it('carries childModel from the action', () => {
        const result = transformAction({
          type: 'SetFieldActionRest',
          fieldName: 'serialNumber',
          childModel: 'hardware_property_group',
          setFieldActionType: 'manual',
          fieldValue: { type: 'string', value: 'x' },
        })
        expect(result.childModel).toBe('hardware_property_group')
      })

      it('defaults childModel to null when absent', () => {
        const result = transformAction({
          type: 'SetFieldActionRest',
          fieldName: 'serialNumber',
          setFieldActionType: 'manual',
          fieldValue: { type: 'string', value: 'x' },
        })
        expect(result.childModel).toBeNull()
      })
    })

    describe('transformActionForServer — setValue childModel', () => {
      it('sends childModel from the action when present', () => {
        const result = transformActionForServer({
          actionType: 'setValue',
          action: 'serialNumber',
          childModel: 'hardware_property_group',
          setFieldActionType: 'manual',
          valueType: 'long',
          value: 5,
        })
        expect(result.childModel).toBe('hardware_property_group')
      })

      it('falls back to childModel from dot notation', () => {
        const result = transformActionForServer({
          actionType: 'setValue',
          action: 'task.statusId',
          setFieldActionType: 'manual',
          valueType: 'long',
          value: 5,
        })
        expect(result.childModel).toBe('task')
      })

      it('omits childModel entirely when absent and action is not dotted', () => {
        const result = transformActionForServer({
          actionType: 'setValue',
          action: 'statusId',
          setFieldActionType: 'manual',
          valueType: 'long',
          value: 5,
        })
        expect(result).not.toHaveProperty('childModel')
      })
    })
  })
})

// Expression support for content-type actions (reply / note / conversation / ticket_work):
// their expression object is hoisted into the shared expressions map and referenced via
// `$.ExpressionValueRest.<uuid>`, matching how value actions serialize expressions.
describe('advanced-action — content-type expression serialization', () => {
  beforeEach(() => vi.clearAllMocks())

  const EXPR = { expression: '#addDays(2, 2)', outputType: 'string' }

  describe('isExpressionObject', () => {
    it('is true only for an object carrying an `expression`', () => {
      expect(isExpressionObject({ expression: '#x' })).toBe(true)
      expect(isExpressionObject({ expression: '#x', outputType: 'string' })).toBe(true)
    })

    it('is false for plain strings, empty objects, and nullish values', () => {
      expect(isExpressionObject('#x')).toBe(false)
      expect(isExpressionObject('$.ExpressionValueRest.abc')).toBe(false)
      expect(isExpressionObject({})).toBe(false)
      expect(isExpressionObject(null)).toBe(false)
      expect(isExpressionObject(undefined)).toBe(false)
    })
  })

  describe('restoreContentExpression', () => {
    it('restores the expression object from the map for a reference', () => {
      const restored = restoreContentExpression('$.ExpressionValueRest.u1', {
        u1: { expression: '#x', outputType: 'number' },
      })
      expect(restored).toEqual({ expression: '#x', outputType: 'number' })
    })

    it('defaults outputType to string and carries variableMetadata', () => {
      const restored = restoreContentExpression('$.ExpressionValueRest.u1', {
        u1: { expression: '#x', variableMetadata: { a: 1 } },
      })
      expect(restored).toEqual({
        expression: '#x',
        outputType: 'string',
        variableMetadata: { a: 1 },
      })
    })

    it('returns empty string for a dangling reference or null map', () => {
      expect(restoreContentExpression('$.ExpressionValueRest.missing', {})).toBe('')
      expect(restoreContentExpression('$.ExpressionValueRest.u1', null)).toBe('')
    })

    it('passes through inline objects, plain references, and non-strings untouched', () => {
      const inline = { expression: '#x', outputType: 'string' }
      expect(restoreContentExpression(inline, {})).toBe(inline)
      expect(restoreContentExpression('$.ReferenceValueRest.abc', {})).toBe(
        '$.ReferenceValueRest.abc'
      )
      expect(restoreContentExpression('plain text', {})).toBe('plain text')
      expect(restoreContentExpression(undefined, {})).toBe(undefined)
    })
  })

  describe('transformExpressionForServer — hoists content actions', () => {
    // client field per action type that holds the expression object
    const cases = [
      { actionType: 'reply_to_requester', field: 'content' },
      { actionType: 'note', field: 'noteDescription' },
      { actionType: 'conversation', field: 'conversationDetails' },
      { actionType: 'ticket_work', field: 'conversationDetails' },
      { actionType: 'api', field: 'url' },
    ]

    cases.forEach(({ actionType, field }) => {
      it(`hoists ${actionType} expression into the map and stamps _contentExpressionUuids`, () => {
        const action = { actionType, [field]: { ...EXPR } }
        const map = transformExpressionForServer(action)
        expect(map).toEqual({ 'gen-id': { expression: EXPR.expression, outputType: 'string' } })
        expect(action._contentExpressionUuids).toEqual({ [field]: 'gen-id' })
      })

      it(`does NOT hoist ${actionType} when the content is a plain string`, () => {
        const action = { actionType, [field]: 'just text' }
        expect(transformExpressionForServer(action)).toEqual({})
        expect(action._contentExpressionUuids).toBeUndefined()
      })
    })

    it('still hoists value-action expressions (regression)', () => {
      const action = { valueOriginType: 'expression', value: { ...EXPR } }
      const map = transformExpressionForServer(action)
      expect(map).toEqual({ 'gen-id': { expression: EXPR.expression, outputType: 'string' } })
      expect(action._expressionUuid).toBe('gen-id')
    })

    it('includes variableMetadata when present on a content expression', () => {
      const action = {
        actionType: 'note',
        noteDescription: { expression: '#x', outputType: 'string', variableMetadata: { a: 1 } },
      }
      const map = transformExpressionForServer(action)
      expect(map['gen-id'].variableMetadata).toEqual({ a: 1 })
    })
  })

  describe('transformActionForServer — emits the reference when hoisted', () => {
    it('reply → responseTemplateContent reference (and skips keyword extraction)', () => {
      const result = transformActionForServer({
        actionType: 'reply_to_requester',
        _contentExpressionUuids: { content: 'abc' },
        content: { ...EXPR },
        fileAttachments: [],
      })
      expect(result.responseTemplateContent).toBe('$.ExpressionValueRest.abc')
      expect(result).not.toHaveProperty('contentKeywords')
    })

    it('note → noteDescription reference', () => {
      const result = transformActionForServer({
        actionType: 'note',
        _contentExpressionUuids: { noteDescription: 'abc' },
        noteName: 'n',
        noteDescription: { ...EXPR },
      })
      expect(result.noteDescription).toBe('$.ExpressionValueRest.abc')
    })

    it('conversation → conversationContent reference', () => {
      const result = transformActionForServer({
        actionType: 'conversation',
        _contentExpressionUuids: { conversationDetails: 'abc' },
        conversationType: 'public',
        conversationFileAttachments: [],
        conversationDetails: { ...EXPR },
      })
      expect(result.conversationContent).toBe('$.ExpressionValueRest.abc')
    })

    it('ticket_work → workDetails reference', () => {
      const result = transformActionForServer({
        actionType: 'ticket_work',
        _contentExpressionUuids: { conversationDetails: 'abc' },
        conversationType: 'public',
        conversationFileAttachments: [],
        conversationDetails: { ...EXPR },
      })
      expect(result.workDetails).toBe('$.ExpressionValueRest.abc')
    })

    it('reply → raw content passes through when not an expression', () => {
      const result = transformActionForServer({
        actionType: 'reply_to_requester',
        content: 'hello world',
        fileAttachments: [],
      })
      expect(result.responseTemplateContent).toBe('hello world')
    })
  })

  describe('transformAction — restores content expression on load', () => {
    const cases = [
      {
        type: 'ReplyToRequesterActionRest',
        serverField: 'responseTemplateContent',
        clientField: 'content',
      },
      { type: 'NoteActionRest', serverField: 'noteDescription', clientField: 'noteDescription' },
      {
        type: 'ConversationActionRest',
        serverField: 'conversationContent',
        clientField: 'conversationDetails',
      },
      {
        type: 'TicketWorkActionRest',
        serverField: 'workDetails',
        clientField: 'conversationDetails',
      },
    ]

    cases.forEach(({ type, serverField, clientField }) => {
      it(`${type}: ${serverField} reference → ${clientField} expression object`, () => {
        const result = transformAction(
          { type, [serverField]: '$.ExpressionValueRest.u1' },
          { u1: { expression: '#x', outputType: 'string' } }
        )
        expect(result[clientField]).toEqual({ expression: '#x', outputType: 'string' })
      })
    })

    it('reply: legacy inline expression object passes through unchanged', () => {
      const result = transformAction(
        { type: 'ReplyToRequesterActionRest', responseTemplateContent: { ...EXPR } },
        {}
      )
      expect(result.content).toEqual(EXPR)
    })
  })

  describe('round-trip: hoist → to-server → from-server restore', () => {
    it('reply expression survives a full serialize/deserialize cycle', () => {
      const action = {
        actionType: 'reply_to_requester',
        content: { ...EXPR },
        fileAttachments: [],
      }
      const expressions = transformExpressionForServer(action)
      const server = transformActionForServer(action)

      expect(expressions).toEqual({ 'gen-id': { ...EXPR } })
      expect(server.responseTemplateContent).toBe('$.ExpressionValueRest.gen-id')

      const client = transformAction(
        {
          type: 'ReplyToRequesterActionRest',
          responseTemplateContent: server.responseTemplateContent,
        },
        expressions
      )
      expect(client.content).toEqual(EXPR)
    })

    it('api url expression survives a full serialize/deserialize cycle', () => {
      const action = { actionType: 'api', requestType: 'get', url: { ...EXPR } }
      const expressions = transformExpressionForServer(action)
      const server = transformActionForServer(action)

      expect(expressions).toEqual({ 'gen-id': { ...EXPR } })
      expect(server.url).toBe('$.ExpressionValueRest.gen-id')

      const client = transformAction({ type: 'APIActionRest', url: server.url }, expressions)
      expect(client.url).toEqual(EXPR)
    })

    it('api url and payload expressions both survive a full serialize/deserialize cycle', () => {
      generateId.mockReturnValueOnce('u-url').mockReturnValueOnce('u-body')
      const BODY = { expression: "#concat('{', '}')", outputType: 'string' }
      const action = { actionType: 'api', requestType: 'post', url: { ...EXPR }, requestJson: BODY }
      const expressions = transformExpressionForServer(action)
      const server = transformActionForServer(action)

      expect(expressions).toEqual({ 'u-url': { ...EXPR }, 'u-body': BODY })
      expect(server.url).toBe('$.ExpressionValueRest.u-url')
      expect(server.requestJson).toBe('$.ExpressionValueRest.u-body')

      const client = transformAction(
        { type: 'APIActionRest', url: server.url, requestJson: server.requestJson },
        expressions
      )
      expect(client.url).toEqual(EXPR)
      expect(client.requestJson).toEqual(BODY)
    })

    it('an expression payload with a direct url hoists only the payload', () => {
      const BODY = { expression: '#x', outputType: 'string' }
      const action = { actionType: 'api', url: 'https://x.test/a', requestJson: BODY }
      expect(transformExpressionForServer(action)).toEqual({ 'gen-id': BODY })
      const server = transformActionForServer(action)
      expect(server.url).toBe('https://x.test/a')
      expect(server.requestJson).toBe('$.ExpressionValueRest.gen-id')
    })

    it('a stale _contentExpressionUuids from a failed save does not leak into a direct value', () => {
      const action = {
        actionType: 'api',
        url: 'https://x.test/a',
        requestJson: '{"a":1}',
        _contentExpressionUuids: { url: 'old', requestJson: 'old' },
      }
      expect(transformExpressionForServer(action)).toEqual({})
      const server = transformActionForServer(action)
      expect(server.url).toBe('https://x.test/a')
      expect(server.requestJson).toBe('{"a":1}')
    })

    it('a stale _expressionUuid from a failed save does not leak into a direct value', () => {
      const action = { actionType: 'api', url: 'https://x.test/a', _expressionUuid: 'old' }
      expect(transformExpressionForServer(action)).toEqual({})
      expect(transformActionForServer(action).url).toBe('https://x.test/a')
    })

    it('a direct api url with placeholders round-trips untouched', () => {
      const url = 'https://x.test/tickets/{#request.id#}'
      const action = { actionType: 'api', url }
      expect(transformExpressionForServer(action)).toEqual({})
      expect(transformActionForServer(action).url).toBe(url)
      expect(transformAction({ type: 'APIActionRest', url }, {}).url).toBe(url)
    })
  })

  describe('clearDetailsOnArchive (archive_user)', () => {
    it('round-trips selected details and omits the key when nothing is selected', () => {
      const server = transformActionForServer({
        actionType: 'user',
        action: 'archive_user',
        clearDetailsOnArchive: ['email', 'userLogOnName'],
      })
      expect(server).toMatchObject({
        type: 'UserActionRest',
        actionName: 'archive_user',
        clearDetailsOnArchive: ['email', 'userLogOnName'],
      })

      expect(transformAction(server).clearDetailsOnArchive).toEqual(['email', 'userLogOnName'])

      const empty = transformActionForServer({
        actionType: 'user',
        action: 'archive_user',
        clearDetailsOnArchive: [],
      })
      expect('clearDetailsOnArchive' in empty).toBe(false)
      expect('clearDetailsOnArchive' in transformAction(empty)).toBe(false)
    })
  })

  describe('transformExpressionFromServer', () => {
    // Array attribute ← single field reference is stored array-wrapped
    // (ListStringValueRest with value: [token]) — must not crash on .startsWith.
    it('leaves an array-wrapped reference fieldValue untouched', () => {
      const action = {
        type: 'SetFieldActionRest',
        fieldName: 'ccEmailSet',
        valueOriginType: 'reference',
        fieldValue: {
          type: 'ListStringValueRest',
          value: ['$.ReferenceValueRest.{{n1.requesterId.email}}'],
        },
      }
      const out = transformExpressionFromServer({ ...action }, {})
      expect(out.valueOriginType).toBe('reference')
      expect(out.fieldValue.value).toEqual(['$.ReferenceValueRest.{{n1.requesterId.email}}'])
    })

    it('still restores a string ExpressionValueRest reference to expression mode', () => {
      const out = transformExpressionFromServer(
        {
          valueOriginType: 'reference',
          fieldValue: { type: 'StringValueRest', value: '$.ExpressionValueRest.u1' },
        },
        { u1: { expression: '#a + #b', outputType: 'string' } }
      )
      expect(out.valueOriginType).toBe('expression')
      expect(out.value).toEqual({ expression: '#a + #b', outputType: 'string' })
      expect(out.fieldValue).toBeUndefined()
    })
  })

  describe('announcement state action (enable/disable)', () => {
    it('sends only objectId + actionName, never the create-announcement body', () => {
      const out = transformActionForServer({
        actionType: 'announcement_state',
        action: 'disable_announcement',
        objectId: 42,
      })
      expect(out.actionName).toBe('disable_announcement')
      expect(out.objectId).toBe(42)
      expect(out.type).toBe('AnnouncementStateActionRest')
      // transformAnnouncementForServer's create-form fields must not leak in
      expect(out).not.toHaveProperty('detail')
      expect(out).not.toHaveProperty('enableCportal')
      expect(out).not.toHaveProperty('durationUnit')
    })

    it('keeps enable_announcement on the same shape', () => {
      const out = transformActionForServer({
        actionType: 'announcement_state',
        action: 'enable_announcement',
        objectId: 7,
      })
      expect(out.actionName).toBe('enable_announcement')
      expect(out.objectId).toBe(7)
    })

    it('passes a reference token through as objectId', () => {
      const ref = '$.ReferenceValueRest.{{node-action-1.id}}'
      const out = transformActionForServer({
        actionType: 'announcement_state',
        action: 'enable_announcement',
        objectId: ref,
      })
      expect(out.objectId).toBe(ref)
    })

    it('leaves create_announcement on the full announcement body', () => {
      const out = transformActionForServer({
        actionType: 'announcement',
        action: 'create_announcement',
        name: 'Outage',
      })
      expect(out.type).toBe('AnnouncementActionRest')
      expect(out).not.toHaveProperty('objectId')
    })

    it('restores objectId from the server shape', () => {
      const out = transformAction({
        type: 'AnnouncementStateActionRest',
        actionName: 'disable_announcement',
        objectId: 42,
      })
      expect(out.actionType).toBe('announcement_state')
      expect(out.action).toBe('disable_announcement')
      expect(out.objectId).toBe(42)
    })

    it('does not throw on the state action type — an unmapped type blanks the whole category', () => {
      expect(() =>
        transformAvailableAction({
          type: 'AnnouncementStateActionRest',
          fieldName: 'objectId',
          groupType: 'disable_announcement',
        })
      ).not.toThrow()
      expect(
        transformAvailableAction({
          type: 'AnnouncementStateActionRest',
          groupType: 'enable_announcement',
        }).type
      ).toBe('announcement_state')
    })
  })
})
