import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    SERVICE_CATALOG: 'service_catalog',
    CHANGE: 'change',
    TASK: 'task',
    ASSET: 'asset',
    PROJECT: 'project',
  },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  transformAvailableQualification: vi.fn((q) => ({ ...q, transformed: true })),
  transformQualificationForServer: vi.fn((q) => ({ serverQual: true })),
  transformQualification: vi.fn((q) => ({ clientQual: true })),
}))
vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  externalFormRulesQualificationsForAsset: vi.fn(() => []),
  assetExteranSystemField: vi.fn(() => []),
}))

import {
  formRulesSupportedModules,
  formRulesTabMap,
  mandatorySystemFieldParamNames,
  ignoreSetValueFiledParamNames,
  transformAction,
  transformActionForServer,
  executionTypeMap,
  userTypeMap,
  eventTypeMap,
  ruleExecutionOptions,
  ruleApplicableOptions,
  ruleEventOptions,
  actionOptions,
  transformFormRuleForServer,
  transformFormRuleForList,
  transformSupportData,
} from '@data/form-rules'
import { externalFormRulesQualificationsForAsset } from '@modules/service-catalog/utils/requester-field-data'

describe('form-rules.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('formRulesSupportedModules', () => {
    it('contains expected modules', () => {
      expect(formRulesSupportedModules).toContain('request')
      expect(formRulesSupportedModules).toContain('asset')
      expect(formRulesSupportedModules).toHaveLength(6)
    })
  })

  describe('formRulesTabMap', () => {
    it('returns change-specific tabs for change module', () => {
      const map = formRulesTabMap('change')
      expect(map.collaboration_tab).toBe('work')
      expect(map.impact).toBe('impact')
    })

    it('keeps no conversation/resolution keys for change', () => {
      const map = formRulesTabMap('change')
      expect(map).not.toHaveProperty('conversation_tab')
      expect(map).not.toHaveProperty('resolution_tab')
    })

    // Rules are looked up by their own key, so work_tab (support portal) must map alongside conversation_tab
    it.each(['request', 'service_catalog', 'problem'])(
      'maps conversation/resolution for %s',
      (m) => {
        const map = formRulesTabMap(m)
        expect(map.conversation_tab).toBe('work')
        expect(map.work_tab).toBe('work')
        expect(map.resolution_tab).toBe('resolution')
        expect(map.task_tab).toBe('task')
      }
    )

    // v2 split Problem's old Analysis tab into Analysis + Conversation + Resolution
    it('maps analysis_tab to the analysis tab id', () => {
      expect(formRulesTabMap('problem').analysis_tab).toBe('analysis')
    })

    it.each(['request', 'problem', 'change'])(
      'maps similar tickets, SLA and audit trail tabs to detail tab ids for %s',
      (moduleName) => {
        const map = formRulesTabMap(moduleName)
        expect(map.similar_ticket_tab).toBe('similarity')
        expect(map.sla_tab).toBe('sla_history')
        expect(map.audit_trail_tab).toBe('activity')
      }
    )

    it('maps the support portal feedback tab', () => {
      expect(formRulesTabMap('request').feedback_tab).toBe('feedback')
    })
  })

  describe('mandatorySystemFieldParamNames', () => {
    it('contains expected field names', () => {
      expect(mandatorySystemFieldParamNames).toContain('statusId')
      expect(mandatorySystemFieldParamNames).toContain('priorityId')
    })
  })

  describe('ignoreSetValueFiledParamNames', () => {
    it('returns statusId for change module', () => {
      expect(ignoreSetValueFiledParamNames('change')).toEqual(['statusId'])
    })

    it('returns empty array for other modules', () => {
      expect(ignoreSetValueFiledParamNames('request')).toEqual([])
    })
  })

  describe('transformAction', () => {
    it('transforms action with guid', () => {
      const result = transformAction({
        dbKeys: ['key1'],
        actionType: 'show',
        fieldKey: 'field1',
        fieldValue: 'val',
        setFieldActionType: 'type1',
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.value).toEqual(['key1'])
      expect(result.action).toBe('show')
      expect(result.fieldId).toBe('field1')
      expect(result.fieldValue).toBe('val')
    })

    it('transforms filter_data action with split fieldValue', () => {
      const result = transformAction({
        dbKeys: ['key1'],
        actionType: 'filter_data',
        fieldKey: 'field1',
        fieldValue: ['userField1', 'requestField1'],
      })
      expect(result.fieldValue).toEqual({
        userField: 'userField1',
        requestField: 'requestField1',
      })
    })

    // Imp 36607: the appendTags flag round-trips server -> client.
    it('carries the appendTags flag from the server action', () => {
      const result = transformAction({
        actionType: 'set_value',
        fieldKey: 'tags',
        fieldValue: ['a'],
        appendTags: true,
      })
      expect(result.appendTags).toBe(true)
    })

    it('defaults appendTags to false when absent (old rules)', () => {
      const result = transformAction({
        actionType: 'set_value',
        fieldKey: 'tags',
        fieldValue: ['a'],
      })
      expect(result.appendTags).toBe(false)
    })
  })

  describe('transformActionForServer', () => {
    it('transforms action for server with objOrder', () => {
      const result = transformActionForServer(
        {
          value: ['key1'],
          action: 'show',
          fieldId: 'field1',
          fieldValue: 'val',
          setFieldActionType: 'type1',
        },
        2
      )
      expect(result.dbKeys).toEqual(['key1'])
      expect(result.actionType).toBe('show')
      expect(result.objOrder).toBe(3)
    })

    it('transforms filter_data action for server', () => {
      const result = transformActionForServer(
        {
          value: ['key1'],
          action: 'filter_data',
          fieldId: 'field1',
          fieldValue: { userField: 'u1', requestField: 'r1' },
        },
        0
      )
      expect(result.fieldValue).toEqual(['u1', 'r1'])
    })

    // Imp 36607: the appendTags flag round-trips client -> server.
    it('emits the appendTags flag for the server', () => {
      const result = transformActionForServer(
        { action: 'set_value', fieldId: 'tags', fieldValue: ['a'], appendTags: true },
        0
      )
      expect(result.appendTags).toBe(true)
    })

    it('defaults appendTags to false when absent', () => {
      const result = transformActionForServer(
        { action: 'set_value', fieldId: 'tags', fieldValue: ['a'] },
        0
      )
      expect(result.appendTags).toBe(false)
    })
  })

  describe('type maps', () => {
    it('executionTypeMap has correct mappings', () => {
      expect(executionTypeMap.create_and_edit).toBe('on_create_and_update')
      expect(executionTypeMap.create).toBe('on_create')
      expect(executionTypeMap.edit).toBe('on_update')
    })

    it('userTypeMap has correct mappings', () => {
      expect(userTypeMap.all).toBe('all_users')
      expect(userTypeMap.technician).toBe('all_technicians')
    })

    it('eventTypeMap has correct mappings', () => {
      expect(eventTypeMap.load).toBe('on_form_load')
      expect(eventTypeMap.change).toBe('on_field_change')
    })
  })

  describe('option functions', () => {
    it('ruleExecutionOptions returns options', () => {
      const options = ruleExecutionOptions()
      expect(options).toHaveLength(3)
      expect(options[0].value).toBe('on_create_and_update')
    })

    it('ruleApplicableOptions returns options', () => {
      const options = ruleApplicableOptions()
      expect(options).toHaveLength(4)
    })

    it('ruleEventOptions returns options', () => {
      const options = ruleEventOptions()
      expect(options).toHaveLength(3)
    })

    it('actionOptions returns all action types', () => {
      const options = actionOptions()
      expect(options.length).toBeGreaterThanOrEqual(10)
      expect(options.find((o) => o.key === 'show')).toBeDefined()
      expect(options.find((o) => o.key === 'filter_data')).toBeDefined()
    })
  })

  describe('transformFormRuleForServer', () => {
    it('transforms form rule for server', () => {
      const result = transformFormRuleForServer({
        name: 'Rule 1',
        description: 'desc',
        formRuleExecutionOn: 'on_create',
        formRuleUserType: 'all_users',
        formRuleEvent: 'on_form_load',
        fieldsChangedTrigger: ['field1'],
        qualifications: { groups: [{ id: 1 }], operators: [] },
        actions: [{ value: ['k1'], action: 'show', fieldId: 'f1', fieldValue: 'v' }],
        reversibleAction: true,
        enabled: true,
      })
      expect(result.name).toBe('Rule 1')
      expect(result.qualification).toEqual({ serverQual: true })
      expect(result.actions).toHaveLength(1)
      expect(result.reversibleAction).toBe(true)
      expect(result.disabled).toBe(false)
    })

    it('sets reversibleAction to false when no qualification groups', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        qualifications: { groups: [] },
        actions: [],
        reversibleAction: true,
      })
      expect(result.reversibleAction).toBe(false)
    })

    it('keeps fieldsChangedTrigger for on_field_change', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        formRuleEvent: 'on_field_change',
        fieldsChangedTrigger: ['field1'],
        qualifications: { groups: [] },
        actions: [],
      })
      expect(result.fieldsChangedTrigger).toEqual(['field1'])
    })

    it('clears fieldsChangedTrigger for on_form_submit', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        formRuleEvent: 'on_form_submit',
        fieldsChangedTrigger: ['field1'],
        qualifications: { groups: [] },
        actions: [],
      })
      expect(result.fieldsChangedTrigger).toEqual([])
    })

    it('clears fieldsChangedTrigger for on_form_load', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        formRuleEvent: 'on_form_load',
        fieldsChangedTrigger: ['field1'],
        qualifications: { groups: [] },
        actions: [],
      })
      expect(result.fieldsChangedTrigger).toEqual([])
    })
  })

  describe('transformFormRuleForList', () => {
    it('transforms form rule for list', () => {
      const result = transformFormRuleForList({
        id: 1,
        name: 'Rule 1',
        refId: 10,
        formRuleExecutionOn: 'on_create',
        formRuleUserType: 'all_users',
        formRuleEvent: 'on_form_load',
        fieldsChangedTrigger: ['field1'],
        refModel: 'request',
        qualification: { groups: [], operators: [] },
        actions: [
          { dbKeys: ['k1'], actionType: 'show', fieldKey: 'f1', fieldValue: 'v', objOrder: 1 },
        ],
        reversibleAction: true,
        description: 'desc',
        deleteableOob: true,
        disabled: false,
        updatebleOob: true,
        createdTime: 1000,
      })
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.moduleName).toBe('request')
      expect(result.canDelete).toBe(true)
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(true)
      expect(result.createdAt).toBe(1000)
    })

    it('omits parentId when no refId', () => {
      const result = transformFormRuleForList({
        id: 1,
        name: 'Rule',
        qualification: { groups: [], operators: [] },
        actions: [],
        deleteableOob: true,
        disabled: false,
        updatebleOob: true,
        createdTime: 1000,
      })
      expect(result.parentId).toBeUndefined()
    })

    it('sorts actions by objOrder', () => {
      const result = transformFormRuleForList({
        id: 1,
        name: 'Rule',
        qualification: {},
        actions: [
          { dbKeys: ['k2'], actionType: 'hide', fieldKey: 'f2', fieldValue: 'v2', objOrder: 2 },
          { dbKeys: ['k1'], actionType: 'show', fieldKey: 'f1', fieldValue: 'v1', objOrder: 1 },
        ],
        deleteableOob: true,
        disabled: false,
        updatebleOob: true,
        createdTime: 1000,
      })
      expect(result.actions[0].action).toBe('show')
      expect(result.actions[1].action).toBe('hide')
    })

    it('handles null actions', () => {
      const result = transformFormRuleForList({
        id: 1,
        name: 'Rule',
        qualification: {},
        actions: null,
        deleteableOob: true,
        disabled: true,
        updatebleOob: true,
        createdTime: 1000,
      })
      expect(result.actions).toEqual([])
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformFormRuleForServer - additional branches', () => {
    it('does not include disabled when enabled not in rule', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        qualifications: { groups: [] },
        actions: [],
      })
      expect(result).not.toHaveProperty('disabled')
    })

    it('includes disabled as true when enabled is false', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        qualifications: { groups: [] },
        actions: [],
        enabled: false,
      })
      expect(result.disabled).toBe(true)
    })

    it('handles null qualifications groups', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        qualifications: null,
        actions: [],
        reversibleAction: true,
      })
      expect(result.reversibleAction).toBe(false)
    })

    it('handles null actions', () => {
      const result = transformFormRuleForServer({
        name: 'Rule',
        qualifications: { groups: [] },
        actions: null,
      })
      expect(result.actions).toEqual([])
    })
  })

  describe('transformSupportData', () => {
    it('transforms support data for request module', () => {
      const result = transformSupportData('request', {
        qualPropList: [{ displayName: 'Status', inputTypes: 'dropdown', key: 'request.statusId' }],
        actionKeys: [{ key: 'statusId', value: 'Status' }],
        formRuleTabs: [
          { key: 'conversation_tab', value: 'Conversation Section' },
          { key: 'resolution_tab', value: 'Resolution Section' },
        ],
      })
      expect(result.qualifications).toHaveLength(1)
      expect(result.actions).toHaveLength(3) // 1 from data + 2 for link_asset/link_ci
      expect(result.tabs.map((t) => t.key)).toEqual(['work', 'resolution'])
    })

    it('adds requester and status actions for service_catalog module', () => {
      const result = transformSupportData('service_catalog', {
        qualPropList: [],
        actionKeys: [],
        formRuleTabs: [],
      })
      // service_catalog adds requester + status + link_asset + link_ci
      const actionKeys = result.actions.map((a) => a.key)
      expect(actionKeys).toContain('requester')
      expect(actionKeys).toContain('statusId')
      expect(actionKeys).toContain('linkAssetIds')
      expect(actionKeys).toContain('linkCiIds')
    })

    it('adds link_asset and link_ci for change module', () => {
      const result = transformSupportData('change', {
        qualPropList: [],
        actionKeys: [],
        formRuleTabs: [],
      })
      const actionKeys = result.actions.map((a) => a.key)
      expect(actionKeys).toContain('linkAssetIds')
      expect(actionKeys).toContain('linkCiIds')
    })

    it('adds change-specific planning tabs for change module', () => {
      const result = transformSupportData('change', {
        qualPropList: [],
        actionKeys: [],
        formRuleTabs: [],
      })
      const tabKeys = result.tabs.map((t) => t.key)
      expect(tabKeys).toContain('impact')
      expect(tabKeys).toContain('rolloutPlan')
      expect(tabKeys).toContain('backoutPlan')
    })

    it('does not add link_asset/link_ci for task module', () => {
      const result = transformSupportData('task', {
        qualPropList: [],
        actionKeys: [],
        formRuleTabs: [],
      })
      const actionKeys = result.actions.map((a) => a.key)
      expect(actionKeys).not.toContain('linkAssetIds')
      expect(actionKeys).not.toContain('linkCiIds')
    })

    // requesterEmail qualifications are now RETAINED so the Requester system
    // field's "From" mapping can source them (feature parity with Assignee).
    // Only description is filtered out.
    it('filters out description but keeps requesterEmail in qualifications', () => {
      const result = transformSupportData('request', {
        qualPropList: [
          { displayName: 'Email', inputTypes: 'requesterEmail', key: 'request.email' },
          { displayName: 'Description', inputTypes: 'description', key: 'request.description' },
          { displayName: 'Status', inputTypes: 'dropdown', key: 'request.statusId' },
        ],
        actionKeys: [],
        formRuleTabs: [],
      })
      expect(result.qualifications).toHaveLength(2)
      const keys = result.qualifications.map((q) => q.key)
      expect(keys).toContain('request.email')
      expect(keys).toContain('request.statusId')
      expect(keys).not.toContain('request.description')
    })

    it('keeps the system attachment field in qualifications', () => {
      // A form rule can ask whether an attachment is present; the server serves the field with
      // is-empty / is-not-empty operators.
      const result = transformSupportData('request', {
        qualPropList: [
          { displayName: 'Attachment', inputTypes: 'file', key: 'request.fileAttachments' },
        ],
        actionKeys: [],
        formRuleTabs: [],
      })
      expect(result.qualifications).toHaveLength(1)
    })

    it('filters out section and label custom field subtypes', () => {
      const result = transformSupportData('request', {
        qualPropList: [
          {
            displayName: 'Section',
            inputTypes: 'customfield',
            key: 'field1',
            field: { subType: 'section', type: 'SectionFieldRest' },
          },
          {
            displayName: 'Label',
            inputTypes: 'customfield',
            key: 'field2',
            field: { subType: 'label', type: 'LabelFieldRest' },
          },
          {
            displayName: 'Text',
            inputTypes: 'customfield',
            key: 'field3',
            field: { subType: 'text', type: 'TextFieldRest' },
          },
        ],
        actionKeys: [],
        formRuleTabs: [],
      })
      expect(result.qualifications).toHaveLength(1)
    })

    it('keeps attachment custom fields in qualifications', () => {
      const result = transformSupportData('request', {
        qualPropList: [
          {
            displayName: 'Attach',
            inputTypes: 'customfield',
            key: 'field1',
            field: { subType: 'attachment', type: 'AttachmentFieldRest' },
          },
        ],
        actionKeys: [],
        formRuleTabs: [],
      })
      expect(result.qualifications).toHaveLength(1)
    })

    it('handles empty/null arrays gracefully', () => {
      const result = transformSupportData('request', {
        qualPropList: null,
        actionKeys: null,
        formRuleTabs: null,
      })
      // null arrays are treated as (null || []) = []
      expect(result.qualifications).toEqual([])
      expect(result.tabs).toEqual([])
    })

    // Improvement 42500 — asset qualifications are the server list plus a FE-hardcoded
    // list; server keys arrive module-prefixed, FE keys are bare, so the dedup has to
    // normalize before comparing or it silently keeps both copies.
    describe('asset FE-hardcoded qualification dedup', () => {
      const vendorQual = {
        displayName: 'Vendor',
        key: 'vendorId',
        inputTypes: 'vendor',
        operandType: 'PropertyOperandRest',
      }

      beforeEach(() => {
        externalFormRulesQualificationsForAsset.mockReturnValue([vendorQual])
      })

      afterEach(() => {
        externalFormRulesQualificationsForAsset.mockReturnValue([])
      })

      it('drops the FE entry when the server returns the module-prefixed key', () => {
        const result = transformSupportData('asset', {
          qualPropList: [{ displayName: 'Vendor', inputTypes: 'vendor', key: 'asset.vendorId' }],
          actionKeys: [],
          formRuleTabs: [],
        })
        expect(result.qualifications.map((q) => q.key)).toEqual(['asset.vendorId'])
      })

      it('drops the FE entry when the server returns a bare key', () => {
        const result = transformSupportData('asset', {
          qualPropList: [{ displayName: 'Vendor', inputTypes: 'vendor', key: 'vendorId' }],
          actionKeys: [],
          formRuleTabs: [],
        })
        expect(result.qualifications.map((q) => q.key)).toEqual(['vendorId'])
      })

      it('keeps the FE entry when the server does not return that field', () => {
        const result = transformSupportData('asset', {
          qualPropList: [{ displayName: 'Product', inputTypes: 'product', key: 'asset.productId' }],
          actionKeys: [],
          formRuleTabs: [],
        })
        expect(result.qualifications.map((q) => q.key)).toEqual(['asset.productId', 'vendorId'])
      })

      it('does not concat the FE asset list for non-asset modules', () => {
        const result = transformSupportData('request', {
          qualPropList: [{ displayName: 'Vendor', inputTypes: 'vendor', key: 'request.vendorId' }],
          actionKeys: [],
          formRuleTabs: [],
        })
        expect(result.qualifications.map((q) => q.key)).toEqual(['request.vendorId'])
      })

      it('tolerates a server qualification with a null key', () => {
        const result = transformSupportData('asset', {
          qualPropList: [{ displayName: 'Odd', inputTypes: 'text', key: null }],
          actionKeys: [],
          formRuleTabs: [],
        })
        expect(result.qualifications.map((q) => q.key)).toEqual([null, 'vendorId'])
      })
    })
  })
})
