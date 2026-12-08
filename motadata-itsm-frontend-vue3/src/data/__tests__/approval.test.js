import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: { MAKER_CHECKER: 'maker_checker', ASSET_UPDATE: 'asset_update' },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({ ...q, qualForServer: true })),
}))
vi.mock('../value-type', () => ({
  transformValueType: vi.fn((v) => ({ value: v })),
  transformValueTypeForServer: vi.fn((type, v) => ({ value: v })),
}))

import {
  ApprovalTypeOptions,
  transformApprovalWorkflow,
  transformApprovalWorkflowForServer,
  transformApprovalSettings,
  transformApprovalSettingsForServer,
  transformApprovalForServer,
  transformApproval,
  transformApprovalStage,
  transformApprover,
  transformMyApproval,
} from '@data/approval'

describe('approval.js', () => {
  describe('ApprovalTypeOptions', () => {
    it('returns 4 options', () => {
      const options = ApprovalTypeOptions()
      expect(options).toHaveLength(4)
      expect(options.map((o) => o.value)).toEqual([
        'unanimous',
        'majority',
        'anyone',
        'first_approval',
      ])
    })
  })

  describe('transformApprovalWorkflow', () => {
    it('maps basic fields', () => {
      const result = transformApprovalWorkflow({
        id: 1,
        name: 'Approval WF',
        refModel: 'request',
        refId: 10,
        qualification: { groups: [] },
        approvalActionStages: [],
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Approval WF')
      expect(result.moduleName).toBe('request')
      expect(result.parentId).toBe(10)
    })

    it('excludes parentId when refId is falsy', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [],
      })
      expect(result).not.toHaveProperty('parentId')
    })

    it('overrides moduleName to ASSET_UPDATE when workflowCategory is MAKER_CHECKER', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [],
        workflowCategory: 'maker_checker',
      })
      expect(result.moduleName).toBe('asset_update')
      expect(result.workflowCategory).toBe('maker_checker')
    })

    it('transforms approval action stages with guid', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          {
            stage: 1,
            subject: 'Stage 1',
            approvalType: 'unanimous',
            groupIds: [1],
            technicianGroupIds: [2],
            approverIds: [3],
          },
        ],
      })
      expect(result.actions).toHaveLength(1)
      expect(result.actions[0].guid).toBe('mock-guid')
      expect(result.actions[0].subject).toBe('Stage 1')
      expect(result.actions[0].requesterGroups).toEqual([1])
      expect(result.actions[0].technicianGroups).toEqual([2])
      expect(result.actions[0].users).toEqual([3])
    })
  })

  describe('transformApprovalWorkflowForServer', () => {
    it('maps basic fields', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: { groups: [] },
        actions: [],
      })
      expect(result.name).toBe('WF')
      expect(result.qualification).toHaveProperty('qualForServer')
    })

    it('includes assetTypeModel when assetTypeModuleName is present', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [],
        assetTypeModuleName: 'hardware',
      })
      expect(result.assetTypeModel).toBe('hardware')
    })

    it('includes workflowCategory when present', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [],
        workflowCategory: 'maker_checker',
      })
      expect(result.workflowCategory).toBe('maker_checker')
    })
  })

  describe('transformApprovalSettings', () => {
    it('maps all settings fields', () => {
      const result = transformApprovalSettings({
        approvalType: 'unanimous',
        approvalManualCreateAllowed: true,
        approvalNoteRequiredForRejection: false,
        approvalRequestDefaultStatus: 1,
        approvalRequestOnApprovedStatus: 2,
        approvalRequestOnRejectStatus: 3,
        approvalRequestOnReferredBackStatus: 4,
        approvalProblemDefaultStatus: 5,
        approvalProblemOnApprovedStatus: 6,
        approvalProblemOnRejectStatus: 7,
        approvalProblemOnReferredBackStatus: 8,
        approvalAssetDefaultStatus: 9,
        approvalAssetOnApprovedStatus: 10,
        approvalAssetOnRejectStatus: 11,
        approvalAssetOnReferredBackStatus: 12,
        approvalCmdbDefaultStatus: 13,
        approvalCmdbOnApprovedStatus: 14,
        approvalCmdbOnRejectStatus: 15,
        approvalCmdbOnReferredBackStatus: 16,
        allowAddNoteOnApprovingRejectingApproval: true,
        skipRequesterAsApprover: false,
        allowToUpdateSRFieldAfterApproval: true,
        responseRequiredFromAllApprovers: false,
        decisionTypesForResponseRequiredFromAllApprovers: ['approve'],
      })
      expect(result.approvalType).toBe('unanimous')
      expect(result.allowToCreateManualApproval).toBe(true)
      expect(result.requestStatus).toBe(1)
      expect(result.ciReferredBackStatus).toBe(16)
    })
  })

  describe('transformApprovalSettingsForServer', () => {
    it('maps all settings fields back to server format', () => {
      const result = transformApprovalSettingsForServer({
        approvalType: 'unanimous',
        allowToCreateManualApproval: true,
        noteRequiredToReject: false,
        requestStatus: 1,
        requestApprovedStatus: 2,
        requestRejectedStatus: 3,
        requestReferredBackStatus: 4,
        problemStatus: 5,
        problemApprovedStatus: 6,
        problemRejectedStatus: 7,
        problemReferredBackStatus: 8,
        assetStatus: 9,
        assetApprovedStatus: 10,
        assetRejectedStatus: 11,
        assetReferredBackStatus: 12,
        ciStatus: 13,
        ciApprovedStatus: 14,
        ciRejectedStatus: 15,
        ciReferredBackStatus: 16,
        allowAddNoteOnApprovingRejectingApproval: true,
        skipRequesterAsApprover: false,
        allowToUpdateSRFieldAfterApproval: true,
        responseRequiredFromAllApprovers: false,
        decisionTypesForResponseRequiredFromAllApprovers: ['approve'],
      })
      expect(result.approvalManualCreateAllowed).toBe(true)
      expect(result.approvalRequestDefaultStatus).toBe(1)
      expect(result.approvalCmdbOnReferredBackStatus).toBe(16)
    })
  })

  describe('transformApprovalForServer', () => {
    it('maps basic fields', () => {
      const result = transformApprovalForServer({
        subject: 'Approve this',
        description: 'Please approve',
        approvalType: 'unanimous',
        requesterGroups: [1],
        users: [2],
        runWorkFlow: true,
        actions: [],
      })
      expect(result.subject).toBe('Approve this')
      expect(result.description).toBe('Please approve')
      expect(result.groupIds).toEqual([1])
      expect(result.approverIds).toEqual([2])
      expect(result.runWorkFlow).toBe(true)
    })
  })

  describe('transformApproval', () => {
    it('maps all fields correctly', () => {
      const result = transformApproval({
        id: 1,
        subject: 'Approval',
        stageStatus: 'pending',
        currentStage: 1,
        totalStage: 3,
        approvalType: 'unanimous',
        approvalStatus: 'pending',
        approvalWorkflowId: 10,
        createdTime: 1000,
        createdById: 5,
        runWorkFlow: true,
        removed: false,
        makerCheckerApproval: false,
        approvalAskOnStatusId: 2,
        refModel: 'request',
      })
      expect(result.activeStage).toBe(1)
      expect(result.totalStage).toBe(3)
      expect(result.status).toBe('pending')
      expect(result.manual).toBe(false)
      expect(result.createdAt).toBe(1000)
      expect(result.archived).toBe(false)
    })

    it('sets manual to true when approvalWorkflowId is 0', () => {
      const result = transformApproval({ approvalWorkflowId: 0 })
      expect(result.manual).toBe(true)
    })
  })

  describe('transformApprovalStage', () => {
    it('maps all fields correctly', () => {
      const result = transformApprovalStage({
        id: 1,
        subject: 'Stage 1',
        description: 'First stage',
        approvalStatus: 'pending',
        approvalType: 'unanimous',
        statusCount: { approved: 1, rejected: 0, pending: 2, ignored: 0 },
        totalApproval: 3,
        makerCheckerApproval: false,
        approvalId: 10,
      })
      expect(result.status).toBe('pending')
      expect(result.stats).toEqual({
        approved: 1,
        rejected: 0,
        pending: 2,
        ignored: 0,
        total: 3,
      })
      expect(result.approvalId).toBe(10)
    })
  })

  describe('transformApprover', () => {
    it('maps all fields correctly', () => {
      const result = transformApprover({
        id: 1,
        approverEmail: 'a@b.com',
        approverName: 'John',
        approvalCreatorName: 'Admin',
        approvalCreatorId: 5,
        approverStatus: 'pending',
        refId: 10,
        approvalModel: 'request',
        approvalParentId: 20,
        updatedById: 3,
        updatedTime: 2000,
        createdById: 4,
        userId: 100,
        approvedUserId: 200,
        makerCheckerApproval: false,
        approvalId: 30,
        approvalAskOnStatusId: 2,
        removed: false,
      })
      expect(result.email).toBe('a@b.com')
      expect(result.name).toBe('John')
      expect(result.approvalRequesterName).toBe('Admin')
      expect(result.approvalRequesterId).toBe(5)
      expect(result.stageId).toBe(10)
      expect(result.parentResource).toBe('request')
      expect(result.parentResourceId).toBe(20)
    })

    it('falls back to approverName when approvalCreatorName is absent', () => {
      const result = transformApprover({ approverName: 'John' })
      expect(result.approvalRequesterName).toBe('John')
    })

    it('falls back to createdById when approvalCreatorId is absent', () => {
      const result = transformApprover({ createdById: 4 })
      expect(result.approvalRequesterId).toBe(4)
    })
  })

  describe('transformMyApproval', () => {
    it('maps all fields correctly', () => {
      const result = transformMyApproval({
        approverId: 1,
        name: 'Request Approval',
        approvalCreatorName: 'Admin',
        requesterName: 'User',
        approverEmail: 'a@b.com',
        approvalId: 10,
        refId: 20,
        subject: 'Approve',
        description: 'Please',
        status: 'pending',
        createdDate: 1000,
        updatedDate: 2000,
        updatedById: 3,
        approvalType: 'unanimous',
        refModel: 'request',
        approvedUserId: 100,
        requesterId: 200,
        makerCheckerApproval: false,
      })
      expect(result.id).toBe(1)
      expect(result.approverId).toBe(1)
      expect(result.parentId).toBe(20)
      expect(result.module).toBe('request')
      expect(result.approvalRequesterName).toBe('Admin')
    })

    it('falls back to requesterName when approvalCreatorName is absent', () => {
      const result = transformMyApproval({ requesterName: 'User' })
      expect(result.approvalRequesterName).toBe('User')
    })
  })

  describe('transformApprovalWorkflowForServer - action transformation branches', () => {
    it('transforms actions with groupId set', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [
          {
            subject: 'Stage 1',
            description: 'desc',
            approvalType: 'unanimous',
            requesterGroups: [1],
            fromRequesterGroup: ['field1'],
            technicianGroups: [2],
            fromTechnicianGroup: ['field2'],
            users: [3],
            fromUsers: ['field3'],
            includeAssetUser: true,
            includeManagerUser: false,
            includeAssigneeManagerUser: false,
            includeDepartmetHead: false,
            id: 10,
            groupId: 5,
            technicianGroupDescription: 'TG desc',
            technicianId: 0,
          },
        ],
      })
      expect(result.approvalActionStages).toHaveLength(1)
      const stage = result.approvalActionStages[0]
      expect(stage.stage).toBe(1)
      expect(stage.subject).toBe('Stage 1')
      expect(stage.approvalType).toBe('unanimous')
      expect(stage.groupIds).toEqual([1])
      expect(stage.technicianGroupIds).toEqual([2])
      expect(stage.approverIds).toEqual([3])
      expect(stage.includeAssetUser).toBe(true)
      // groupId is set and non-zero, so actions should contain groupId entry
      expect(stage.actions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ fieldName: 'groupId' }),
        ])
      )
    })

    it('transforms actions with technicianId set', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [
          {
            subject: 'Stage',
            approvalType: 'anyone',
            requesterGroups: [],
            technicianGroups: [],
            users: [],
            groupId: 0,
            technicianId: 7,
            technicianDescription: 'Tech desc',
          },
        ],
      })
      const stage = result.approvalActionStages[0]
      expect(stage.actions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ fieldName: 'technicianId' }),
        ])
      )
    })

    it('clears actionSet when both groupId and technicianId are 0', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [
          {
            subject: 'Stage',
            approvalType: 'anyone',
            requesterGroups: [],
            technicianGroups: [],
            users: [],
            groupId: 0,
            technicianId: 0,
          },
        ],
      })
      const stage = result.approvalActionStages[0]
      expect(stage.actions).toEqual([])
    })

    it('clears actionSet when groupId and technicianId are falsy', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [
          {
            subject: 'Stage',
            approvalType: 'anyone',
            requesterGroups: [],
            technicianGroups: [],
            users: [],
          },
        ],
      })
      const stage = result.approvalActionStages[0]
      expect(stage.actions).toEqual([])
    })

    it('transforms fromRequesterGroup, fromTechnicianGroup, fromUsers correctly', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [
          {
            subject: 'Stage',
            approvalType: 'unanimous',
            requesterGroups: [],
            fromRequesterGroup: ['rg1', 'rg2'],
            technicianGroups: [],
            fromTechnicianGroup: ['tg1'],
            users: [],
            fromUsers: ['u1'],
          },
        ],
      })
      const stage = result.approvalActionStages[0]
      expect(stage.fromRequesterGroup.type).toBe('ListFieldValueRest')
      expect(stage.fromRequesterGroup.value).toHaveLength(2)
      expect(stage.fromTechnicianGroup.value).toHaveLength(1)
      expect(stage.fromUsers.value).toHaveLength(1)
    })

    it('handles null fromRequesterGroup/fromTechnicianGroup/fromUsers gracefully', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [
          {
            subject: 'Stage',
            approvalType: 'unanimous',
            requesterGroups: [],
            fromRequesterGroup: null,
            technicianGroups: [],
            fromTechnicianGroup: null,
            users: [],
            fromUsers: null,
          },
        ],
      })
      const stage = result.approvalActionStages[0]
      expect(stage.fromRequesterGroup.value).toEqual([])
      expect(stage.fromTechnicianGroup.value).toEqual([])
      expect(stage.fromUsers.value).toEqual([])
    })
  })

  describe('transformApprovalWorkflow - action transform branches', () => {
    it('sets groupId and technicianId from action.actions when present', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          {
            stage: 1,
            subject: 'Stage',
            approvalType: 'unanimous',
            groupIds: [],
            technicianGroupIds: [],
            approverIds: [],
            actions: [
              { fieldName: 'groupId', fieldValue: { value: 10 } },
              { fieldName: 'technicianId', fieldValue: { value: 20 } },
            ],
          },
        ],
      })
      expect(result.actions[0].groupId).toBe(10)
      expect(result.actions[0].technicianId).toBe(20)
    })

    it('sets groupId/technicianId to 0 when actions is undefined', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          {
            stage: 1,
            subject: 'Stage',
            approvalType: 'unanimous',
            groupIds: [],
            technicianGroupIds: [],
            approverIds: [],
          },
        ],
      })
      expect(result.actions[0].groupId).toBe(0)
      expect(result.actions[0].technicianId).toBe(0)
    })

    it('returns 0 when action.actions is empty array', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          {
            stage: 1,
            subject: 'Stage',
            approvalType: 'unanimous',
            groupIds: [],
            technicianGroupIds: [],
            approverIds: [],
            actions: [],
          },
        ],
      })
      expect(result.actions[0].groupId).toBe(0)
      expect(result.actions[0].technicianId).toBe(0)
    })

    it('handles fromRequesterGroup/fromTechnicianGroup/fromUsers as objects with value', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          {
            stage: 1,
            subject: 'Stage',
            approvalType: 'unanimous',
            groupIds: [],
            technicianGroupIds: [],
            approverIds: [],
            fromRequesterGroup: { value: ['rg1'] },
            fromTechnicianGroup: { value: ['tg1'] },
            fromUsers: { value: ['u1'] },
          },
        ],
      })
      expect(result.actions[0].fromRequesterGroup).toHaveLength(1)
      expect(result.actions[0].fromTechnicianGroup).toHaveLength(1)
      expect(result.actions[0].fromUsers).toHaveLength(1)
    })

    it('handles null fromRequesterGroup/fromTechnicianGroup/fromUsers', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          {
            stage: 1,
            subject: 'Stage',
            approvalType: 'unanimous',
            groupIds: [],
            technicianGroupIds: [],
            approverIds: [],
            fromRequesterGroup: null,
            fromTechnicianGroup: null,
            fromUsers: null,
          },
        ],
      })
      expect(result.actions[0].fromRequesterGroup).toEqual([])
      expect(result.actions[0].fromTechnicianGroup).toEqual([])
      expect(result.actions[0].fromUsers).toEqual([])
    })

    it('sets workflowCategory without overriding moduleName for non-maker-checker', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [],
        workflowCategory: 'some_other_category',
        refModel: 'request',
      })
      expect(result.workflowCategory).toBe('some_other_category')
      expect(result.moduleName).toBe('request')
    })

    it('sorts action stages by stage number', () => {
      const result = transformApprovalWorkflow({
        qualification: {},
        approvalActionStages: [
          { stage: 3, subject: 'Third', approvalType: 'anyone', groupIds: [], technicianGroupIds: [], approverIds: [] },
          { stage: 1, subject: 'First', approvalType: 'anyone', groupIds: [], technicianGroupIds: [], approverIds: [] },
          { stage: 2, subject: 'Second', approvalType: 'anyone', groupIds: [], technicianGroupIds: [], approverIds: [] },
        ],
      })
      expect(result.actions[0].subject).toBe('First')
      expect(result.actions[1].subject).toBe('Second')
      expect(result.actions[2].subject).toBe('Third')
    })
  })

  describe('transformApprovalForServer - action transformation', () => {
    it('transforms multiple actions with indices', () => {
      const result = transformApprovalForServer({
        subject: 'Approve',
        description: 'desc',
        approvalType: 'unanimous',
        requesterGroups: [1],
        users: [2],
        runWorkFlow: false,
        actions: [
          {
            subject: 'Stage 1',
            approvalType: 'unanimous',
            requesterGroups: [],
            technicianGroups: [],
            users: [],
            groupId: 5,
            technicianId: 0,
          },
          {
            subject: 'Stage 2',
            approvalType: 'anyone',
            requesterGroups: [],
            technicianGroups: [],
            users: [],
            groupId: 0,
            technicianId: 3,
          },
        ],
      })
      expect(result.approvalStages).toHaveLength(2)
      expect(result.approvalStages[0].stage).toBe(1)
      expect(result.approvalStages[1].stage).toBe(2)
    })
  })

  describe('transformApprovalWorkflowForServer - optional field branches', () => {
    it('excludes assetTypeModel when assetTypeModuleName is absent', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [],
      })
      expect(result).not.toHaveProperty('assetTypeModel')
    })

    it('excludes workflowCategory when absent', () => {
      const result = transformApprovalWorkflowForServer({
        name: 'WF',
        qualifications: {},
        actions: [],
      })
      expect(result).not.toHaveProperty('workflowCategory')
    })
  })

  describe('transformApprovalStage - additional edge cases', () => {
    it('maps makerCheckerApproval', () => {
      const result = transformApprovalStage({
        id: 1,
        subject: 'Stage',
        description: 'desc',
        approvalStatus: 'approved',
        approvalType: 'anyone',
        statusCount: { approved: 1, rejected: 0, pending: 0, ignored: 0 },
        totalApproval: 1,
        makerCheckerApproval: true,
        approvalId: 5,
      })
      expect(result.makerCheckerApproval).toBe(true)
    })
  })

  describe('transformApprover - additional edge cases', () => {
    it('maps makerCheckerApproval and approvalId', () => {
      const result = transformApprover({
        makerCheckerApproval: true,
        approvalId: 55,
        approvalAskOnStatusId: 3,
      })
      expect(result.makerCheckerApproval).toBe(true)
      expect(result.approvalId).toBe(55)
      expect(result.approvalAskOnStatusId).toBe(3)
    })

    it('maps archived from removed', () => {
      const result = transformApprover({ removed: true })
      expect(result.archived).toBe(true)
    })
  })

  describe('transformMyApproval - additional edge cases', () => {
    it('maps makerCheckerApproval', () => {
      const result = transformMyApproval({ makerCheckerApproval: true })
      expect(result.makerCheckerApproval).toBe(true)
    })

    it('maps approvedUserId and requesterId', () => {
      const result = transformMyApproval({ approvedUserId: 10, requesterId: 20 })
      expect(result.approvedUserId).toBe(10)
      expect(result.requesterId).toBe(20)
    })
  })

  describe('transformApproval - additional edge cases', () => {
    it('maps makerCheckerApproval and approvalAskOnStatusId', () => {
      const result = transformApproval({ makerCheckerApproval: true, approvalAskOnStatusId: 5 })
      expect(result.makerCheckerApproval).toBe(true)
      expect(result.approvalAskOnStatusId).toBe(5)
    })

    it('maps refModel', () => {
      const result = transformApproval({ refModel: 'problem' })
      expect(result.refModel).toBe('problem')
    })
  })
})
